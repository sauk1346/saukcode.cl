"""
Prueba de la federación Azure → AWS (requerimiento 1, H1) con tokens JWT firmados.

Qué hace: reproduce, en el computador y sin cuentas en la nube, la validación que
AWS STS hace en `AssumeRoleWithWebIdentity` según su documentación
(fuentes/aws-azure.md, temas 1 y 2):
  1. el emisor (iss) debe ser un proveedor OIDC registrado en IAM;
  2. la firma debe verificarse con las claves públicas de ese emisor;
  3. el token debe estar vigente;
  4. la audiencia debe estar en la lista del proveedor (si el token trae «azp»,
     STS usa «azp» como audiencia);
  5. la política de confianza del rol debe cumplirse (Principal, Action y
     Condition).

La política de confianza y los valores se leen de los MISMOS archivos que usa
Terraform (../aws/politica-confianza.json.tftpl y ../aws/federacion.auto.tfvars.json):
si alguien cambia la política, esta prueba evalúa la versión nueva.

Límite (se declara en el informe): es una simulación de la lógica de STS, no STS.
Prueba que las condiciones escritas aceptan solo lo que deben aceptar.

Uso:  uv run --with pyjwt --with cryptography python -I federacion.py
"""

import json
import re
import sys
import time
from pathlib import Path

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa

AQUI = Path(__file__).resolve().parent
AWS = AQUI.parent / "aws"
CUENTA = "111122223333"  # cuenta ficticia de conciliación
DURACION = 900  # segundos solicitados (D-08)

valores = json.loads((AWS / "federacion.auto.tfvars.json").read_text(encoding="utf-8"))
TENANT = valores["tenant_id"]
EMISOR_HOST = f"sts.windows.net/{TENANT}/"
EMISOR_URL = f"https://{EMISOR_HOST}"
PROVEEDOR_ARN = f"arn:aws:iam::{CUENTA}:oidc-provider/{EMISOR_HOST}"

# --- Política de confianza: se renderiza la plantilla de Terraform -------------
plantilla = (AWS / "politica-confianza.json.tftpl").read_text(encoding="utf-8")
sustituciones = {
    "proveedor_oidc_arn": PROVEEDOR_ARN,
    "emisor_host": EMISOR_HOST,
    "audiencia": valores["audiencia"],
    "sujeto": valores["sujeto_conciliacion"],
}
politica = json.loads(re.sub(r"\$\{(\w+)\}", lambda m: sustituciones[m.group(1)], plantilla))

# --- Emisor simulado (Entra ID) y un atacante con su propia clave ---------------
clave_entra = rsa.generate_private_key(public_exponent=65537, key_size=2048)
clave_atacante = rsa.generate_private_key(public_exponent=65537, key_size=2048)
KID = "clave-entra-1"

# Lo que IAM conoce del proveedor registrado (aws_iam_openid_connect_provider).
PROVEEDORES = {
    EMISOR_URL: {
        "arn": PROVEEDOR_ARN,
        "audiencias": [valores["audiencia"]],
        "claves": {KID: clave_entra.public_key()},
    }
}


def token(claims, clave=clave_entra, kid=KID):
    ahora = int(time.time())
    base = {"iat": ahora, "nbf": ahora, "exp": ahora + 3600}
    base.update(claims)
    return jwt.encode(base, clave, algorithm="RS256", headers={"kid": kid})


def evaluar_condiciones(condicion, claims):
    for operador, pares in condicion.items():
        if operador != "StringEquals":
            return False, f"operador no soportado por la prueba: {operador}"
        for clave, esperado in pares.items():
            host, _, claim = clave.rpartition(":")
            valor = claims.get(claim)
            if valor != esperado:
                return False, f"condición {claim} no se cumple ({valor!r})"
    return True, "condiciones cumplidas"


def assume_role_with_web_identity(tok, duracion=DURACION):
    """Devuelve (permitido, motivo) imitando la validación documentada de STS."""
    sin_verificar = jwt.decode(tok, options={"verify_signature": False})
    iss = sin_verificar.get("iss")
    proveedor = PROVEEDORES.get(iss)
    if not proveedor:
        return False, f"InvalidIdentityToken: emisor no registrado ({iss})"
    kid = jwt.get_unverified_header(tok).get("kid")
    clave = proveedor["claves"].get(kid)
    if clave is None:
        return False, "InvalidIdentityToken: clave de firma desconocida"
    # Si el token trae «azp», STS lo usa como audiencia (fuentes/aws-azure.md, tema 2).
    audiencia_efectiva = sin_verificar.get("azp", sin_verificar.get("aud"))
    try:
        claims = jwt.decode(tok, clave, algorithms=["RS256"], options={"verify_aud": False})
    except jwt.ExpiredSignatureError:
        return False, "ExpiredTokenException: token vencido"
    except jwt.InvalidSignatureError:
        return False, "InvalidIdentityToken: la firma no corresponde a las claves del emisor"
    if audiencia_efectiva not in proveedor["audiencias"]:
        return False, f"InvalidIdentityToken: audiencia no registrada ({audiencia_efectiva})"
    if not 900 <= duracion <= 3600:
        return False, "ValidationError: duración fuera de 900 s a MaxSessionDuration"
    claims_politica = dict(claims, aud=audiencia_efectiva)
    for regla in politica["Statement"]:
        if (regla["Effect"] == "Allow"
                and regla["Principal"].get("Federated") == proveedor["arn"]
                and regla["Action"] == "sts:AssumeRoleWithWebIdentity"):
            ok, motivo = evaluar_condiciones(regla.get("Condition", {}), claims_politica)
            if ok:
                return True, f"credenciales temporales por {duracion} s"
            return False, f"AccessDenied: {motivo}"
    return False, "AccessDenied: ninguna regla permite el acceso"


AUD = valores["audiencia"]
SUB_OK = valores["sujeto_conciliacion"]
SUB_API = "7a9b0c1d-0000-4000-8000-0000000a0a01"  # identidad de la API de autorización
casos = [
    ("C1", "Trabajador de conciliación, token v1 para la audiencia de AWS",
     token({"iss": EMISOR_URL, "aud": AUD, "sub": SUB_OK}), True),
    ("C2", "Otra identidad administrada (API de autorización) con la misma audiencia",
     token({"iss": EMISOR_URL, "aud": AUD, "sub": SUB_API}), False),
    ("C3", "Token de otra carga para Microsoft Graph, reutilizado contra AWS",
     token({"iss": EMISOR_URL, "aud": "https://graph.microsoft.com", "sub": SUB_OK}), False),
    ("C4", "Token emitido por otro inquilino de Entra ID",
     token({"iss": "https://sts.windows.net/ffffffff-0000-4000-8000-000000000bad/", "aud": AUD, "sub": SUB_OK}), False),
    ("C5", "Token del trabajador ya vencido (robado de un registro antiguo)",
     token({"iss": EMISOR_URL, "aud": AUD, "sub": SUB_OK, "exp": int(time.time()) - 60}), False),
    ("C6", "Repositorio de pipelines filtrado: el atacante fabrica un token con su clave",
     token({"iss": EMISOR_URL, "aud": AUD, "sub": SUB_OK}, clave=clave_atacante), False),
    ("C7", "Token versión 2 con «azp» (por eso la aplicación fija la versión 1)",
     token({"iss": EMISOR_URL, "aud": AUD, "sub": SUB_OK, "azp": "c11e0000-0000-4000-8000-0000000c0001"}), False),
]

print("Prueba de la federación Azure → AWS (simulación de la validación de AWS STS)")
print(f"Fecha: {time.strftime('%d-%m-%Y %H:%M')} · PyJWT {jwt.__version__}")
print(f"Política evaluada: ../aws/politica-confianza.json.tftpl ({len(politica['Statement'])} regla)")
print(f"Condiciones: {json.dumps(politica['Statement'][0]['Condition'], ensure_ascii=False)}")
print()
print(f"{'Caso':<5}{'Esperado':<11}{'Observado':<11}{'Conforme':<10}Motivo / escenario")
conformes = 0
for cid, escenario, tok, esperado in casos:
    permitido, motivo = assume_role_with_web_identity(tok)
    ok = permitido == esperado
    conformes += ok
    print(f"{cid:<5}{'permite' if esperado else 'deniega':<11}{'permite' if permitido else 'deniega':<11}"
          f"{'sí' if ok else 'NO':<10}{escenario}")
    print(f"{'':<37}→ {motivo}")
print()
print(f"Resultado: {conformes} de {len(casos)} casos conformes.")
sys.exit(0 if conformes == len(casos) else 1)
