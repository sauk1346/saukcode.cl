// Explicaciones del módulo AWS del Caso 1 · AndesPay.
// Los rangos «desde/hasta» son líneas de los archivos de src/data/andespay/fuentes/.
const P_PDP_PEP = {
  p: "¿Dónde están el PDP y el PEP?",
  r: "PDP: Entra ID (personas) y STS (cargas hacia AWS). PEP: Front Door/WAF, APIM, RBAC, la política del bucket y los roles IAM (E3.5).",
};
const P_REPOSITORIO = {
  p: "Si mañana se filtra el repositorio de pipelines, ¿qué puede hacer el atacante y qué no?",
  r: "No encuentra claves: los pipelines usan credenciales federadas por ambiente y la clave IAM se elimina. No puede pedir un token para la audiencia de AWS, porque Entra ID solo lo emite a la identidad administrada del trabajador (la aplicación exige asignación de rol). Si fabrica un token con su propia clave, STS lo rechaza por la firma (caso C6). Lo que sí puede: proponer un cambio malicioso al código, que queda detenido por la aprobación obligatoria del ambiente de producción (E5.7, prueba de federación).",
};
const P_900 = {
  p: "¿Por qué 900 segundos?",
  r: "Es el mínimo que admite STS; reduce la ventana si se roban las credenciales; el SDK las renueva (D-08).",
};

export default {
  id: "aws",
  titulo: "AWS",
  resumen:
    "Describe en Terraform la parte de AndesPay que vive en AWS, la nube secundaria: la conciliación nocturna con el banco. Reemplaza la clave fija de 2023 por una federación con Entra ID que entrega credenciales de 900 segundos, cierra el bucket de intercambio para que solo se alcance por enlace privado y guarda los registros en una cuenta de auditoría donde nadie puede borrarlos durante 400 días. Está validado, pero no desplegado: el grupo no tiene cuenta de AWS.",
  comoEs: "el plano de una casa: se revisa antes de construir y se puede repetir igual.",
  comoEsOrigen: "glosario",
  archivos: [
    {
      ruta: "codigo/aws/00_base.tf",
      lenguaje: "hcl",
      titulo: "Base: cuentas, variables y proveedores",
      enUnaFrase:
        "Prepara el terreno: declara las dos cuentas de AWS (conciliación y auditoría) y los datos que los demás archivos necesitan, sin crear todavía ningún recurso de seguridad.",
      comoEs:
        "la primera lámina de un plano: dice en qué terreno se construye y qué datos hay que completar antes de dibujar las piezas.",
      comoEsOrigen: "nuevo",
      remedia: ["H6"],
      bloques: [
        {
          desde: 1,
          hasta: 12,
          titulo: "Encabezado: qué es este módulo",
          texto:
            "Es un comentario, no hace nada por sí solo. Presenta el módulo: la nube secundaria ([[AWS]]) escrita en [[Terraform]]. Explica que hay **dos cuentas**: la de conciliación (donde están la Lambda, el bucket de intercambio con el banco y el rol federado) y la de auditoría (donde se guardan los registros originales y que solo administra Seguridad).",
          detalle:
            "Declara dos límites que conviene decir en la defensa: el código está validado con `terraform validate`, pero **no desplegado**, porque no hay cuenta de AWS (D-13); y los identificadores son ficticios. La separación en dos cuentas es la decisión D-10.",
        },
        {
          desde: 13,
          hasta: 21,
          titulo: "Versión de Terraform y proveedor de AWS",
          texto:
            "Indica qué herramientas se necesitan para leer este plano: Terraform 1.9 o superior y el proveedor oficial de AWS, que es el complemento que le enseña a Terraform qué recursos existen en AWS y qué argumentos acepta cada uno.",
          detalle:
            "`~> 6.0` significa «cualquier versión 6.x». En `validacion.txt` se ve la versión que se usó de verdad: `hashicorp/aws v6.74.0` con Terraform v1.17.2.",
        },
        {
          desde: 22,
          hasta: 42,
          titulo: "Variables de la federación: región, emisor, audiencia y sujeto",
          texto:
            "Una variable es un espacio en blanco del plano que se llena después. Aquí se piden la región de AWS y los tres datos de los que depende la [[Federación]]: el directorio de [[Entra ID]] que emite los tokens (`tenant_id`), la [[Audiencia]] dedicada a AWS y el [[Sujeto]], que es la identidad exacta del trabajador de conciliación.",
          detalle:
            "La región `sa-east-1` (São Paulo) es un **supuesto** declarado en el propio código: el caso no la informa y se eligió por ser la más cercana a Chile. La audiencia viene de la aplicación registrada en `entra/04_aplicacion_aws.tf` y el sujeto, de la identidad administrada de `azure/03_identidades.tf`.",
        },
        {
          desde: 43,
          hasta: 57,
          titulo: "Variables del banco y de la cuenta de auditoría",
          texto:
            "Tres datos más: la cuenta de AWS del banco y el nombre del rol con que el banco entrega sus archivos, y el rol que Terraform usa para entrar a la cuenta de auditoría.",
          detalle:
            "La descripción de `rol_auditoria_arn` ya adelanta la regla: ese rol solo lo puede asumir Seguridad.",
        },
        {
          desde: 58,
          hasta: 73,
          titulo: "Variables de red",
          texto:
            "Identifican la red privada de AWS (VPC) donde corre la conciliación, sus subredes privadas y sus tablas de rutas. Se usan en `02_intercambio.tf` para crear los puntos de enlace privados hacia el bucket.",
          detalle:
            "La VPC es la que se conecta por [[VPN]] con la red virtual de Azure. Las tablas de rutas sirven para el punto de enlace de tipo gateway que usa la Lambda.",
        },
        {
          desde: 74,
          hasta: 94,
          titulo: "Dos proveedores: una entrada para cada cuenta",
          texto:
            "Un bloque `provider` es la puerta por la que Terraform entra a una cuenta. Hay dos: el normal, para la cuenta de conciliación, y uno con el alias `auditoria`, que entra a la cuenta de auditoría asumiendo un rol reservado a Seguridad. Cada recurso de los otros archivos elige por cuál puerta se crea. Además, todo lo que se crea queda etiquetado con proyecto, ambiente y `gestionado_por = terraform`.",
          detalle:
            "Es la [[Separación de funciones]] que pide H6: nadie de Operaciones puede asumir el rol de auditoría, así que quien opera la plataforma no puede tocar la evidencia. La sesión queda identificada como `terraform-seguridad`.",
        },
        {
          desde: 95,
          hasta: 103,
          titulo: "Datos calculados: número de cuenta y dirección del emisor",
          texto:
            "`data` le pregunta a AWS el número de la cuenta de conciliación, para no escribirlo a mano. `locals` arma una sola vez la dirección del [[Emisor]] de los tokens a partir del `tenant_id`: `sts.windows.net/` más el identificador del directorio. Los demás archivos la reutilizan.",
          detalle:
            "Ese formato corresponde a los tokens **versión 1** de Entra ID. Tiene que coincidir exactamente con el campo «iss» del token: si no coincide, STS no reconoce al emisor (caso C4 de la prueba).",
        },
      ],
      preguntas: [],
    },
    {
      ruta: "codigo/aws/01_federacion.tf",
      lenguaje: "hcl",
      titulo: "Federación con Entra ID",
      enUnaFrase:
        "Elimina la clave fija entre Azure y AWS: el trabajador de conciliación presenta un token de Entra ID y AWS le entrega credenciales que vencen a los 900 segundos, con permisos mínimos.",
      comoEs: "entrar a un evento con tu carné: el guardia confía en quien lo emitió.",
      comoEsOrigen: "glosario",
      remedia: ["H1"],
      bloques: [
        {
          desde: 1,
          hasta: 13,
          titulo: "Encabezado: qué remedia y cómo es el flujo",
          texto:
            "Comentario que resume el archivo. Remedia **H1**: la [[Clave IAM]] de 2023, sin rotación en 34 meses, copiada en tres pipelines y con permisos de administrador del bucket. La solución es la [[Federación]]: el trabajador de conciliación pide un token a Entra ID, lo presenta a [[STS]], y STS revisa firma, emisor, vigencia, audiencia y sujeto antes de entregar credenciales por 900 segundos.",
          detalle:
            "Requerimiento 1 del caso. Ítems SE:05 (identidad) y SE:09 (secretos). Controles NIST SP 800-53 Rev. 5: IA-5 (gestión de autenticadores), AC-6 (mínimo privilegio) e IA-9 (identificación y autenticación de servicios). STS es el punto de decisión de política ([[PDP]]) para las cargas hacia AWS. El flujo es la figura 2 del informe. La operación se llama `sts:AssumeRoleWithWebIdentity`.",
        },
        {
          desde: 14,
          hasta: 20,
          titulo: "Registrar a Entra ID como emisor de confianza",
          texto:
            "Le dice a AWS: «confía en los tokens que emite este directorio de Entra ID». Desde ese momento, AWS comprueba la [[Firma]] de cada token con las claves públicas que publica el emisor. También fija la única [[Audiencia]] aceptada: un token emitido para otro destino no sirve.",
          detalle:
            "`url` es la dirección del emisor armada en `00_base.tf`; `client_id_list` es la lista de audiencias, con un solo valor. Es lo que hace fallar los casos C3 (audiencia de Microsoft Graph) y C4 (otro directorio) de la prueba.",
        },
        {
          desde: 21,
          hasta: 36,
          titulo: "El rol que asume el trabajador de conciliación",
          texto:
            "Crea el [[Rol]] `andespay-conciliacion-desde-azure`. La regla que dice quién puede asumirlo (la [[Política de confianza]]) no está escrita aquí: se carga desde el archivo `politica-confianza.json.tftpl` y se le rellenan cuatro datos (proveedor, emisor, audiencia y sujeto).",
          detalle:
            "La política está en un archivo aparte **a propósito**: así la prueba `pruebas/federacion.py` evalúa exactamente las mismas condiciones que usaría AWS. `max_session_duration = 3600` es el tope del rol (1 hora); la sesión que realmente se pide dura 900 segundos (D-08).",
        },
        {
          desde: 37,
          hasta: 55,
          titulo: "Permisos mínimos (1): listar solo las dos carpetas de intercambio",
          texto:
            "Empieza la lista de lo que el rol puede hacer. El primer permiso deja ver el contenido del [[Bucket]], pero solo dentro de dos prefijos (carpetas): `banco/` y `conciliacion/`.",
          detalle:
            "Es AC-6, mínimo privilegio. El comentario lo contrasta con el estado anterior: la clave antigua tenía permisos equivalentes a administrador (H1). Ahora no hay permiso para borrar objetos ni para administrar el bucket.",
        },
        {
          desde: 56,
          hasta: 76,
          titulo: "Permisos mínimos (2): leer del banco, escribir resultados, usar la clave",
          texto:
            "Tres permisos más y nada más: **leer** lo que el banco deja en `banco/`, **escribir** los resultados en `conciliacion/`, y usar la clave de cifrado del bucket para poder abrir y guardar esos archivos.",
          detalle:
            "`s3:GetObject` solo sobre `banco/*` y `s3:PutObject` solo sobre `conciliacion/*`: el trabajador no puede sobrescribir lo que entregó el banco. Los permisos de KMS (`Decrypt`, `GenerateDataKey`) apuntan a una sola clave, la de `02_intercambio.tf`.",
        },
        {
          desde: 77,
          hasta: 91,
          titulo: "Rol propio para la Lambda de conciliación",
          texto:
            "La [[Lambda]] que ejecuta la conciliación nocturna tiene su propio rol, distinto del rol federado. La regla es «una identidad por carga»: cada programa tiene la suya y no se comparten.",
          detalle:
            "Solo el servicio Lambda puede asumir este rol, y la condición `aws:SourceAccount` exige que la solicitud venga de la propia cuenta de conciliación.",
        },
        {
          desde: 92,
          hasta: 116,
          titulo: "Permisos de la Lambda",
          texto:
            "La Lambda puede leer y escribir archivos solo en las carpetas `banco/` y `conciliacion/`, usar la clave de cifrado del bucket y escribir sus propios registros de ejecución. Nada más.",
          detalle:
            "El permiso de registros apunta a un único grupo: `/aws/lambda/andespay-conciliacion`. No tiene permisos sobre IAM ni para administrar el bucket.",
        },
        {
          desde: 117,
          hasta: 131,
          titulo: "El pipeline de despliegue también se federa",
          texto:
            "H1 decía que la clave estaba copiada en tres pipelines. Para que ningún [[Pipeline]] guarde claves de AWS, el que despliega la Lambda también entra con federación: se registra un segundo emisor de confianza, el de GitHub Actions.",
          detalle:
            "Que el pipeline sea GitHub Actions es un **supuesto** (E4.3: se asume que el proveedor de CI/CD admite OIDC). El nombre del repositorio, `andespay/plataforma-pagos`, también es un supuesto y por eso es una variable.",
        },
        {
          desde: 132,
          hasta: 150,
          titulo: "Rol del pipeline: solo el ambiente «produccion»",
          texto:
            "Crea el rol del pipeline y su política de confianza. Solo puede asumirlo un token que venga de ese repositorio **y** de su ambiente `produccion`. Según el comentario del código, ese ambiente exige la aprobación de otra persona antes de ejecutarse.",
          detalle:
            "La condición compara dos campos con igualdad exacta (`StringEquals`): la audiencia `sts.amazonaws.com` y el sujeto `repo:andespay/plataforma-pagos:environment:produccion`. Por eso, si se filtra el repositorio, un cambio malicioso queda detenido en la aprobación (pregunta 1 del banco).",
        },
        {
          desde: 151,
          hasta: 164,
          titulo: "Permisos del pipeline: solo actualizar la función",
          texto:
            "El pipeline puede hacer una sola cosa: actualizar el código de la función `andespay-conciliacion`. No administra identidades ni archivos.",
          detalle:
            "Tres acciones (`lambda:UpdateFunctionCode`, `lambda:GetFunction`, `lambda:PublishVersion`) sobre un único recurso. Sin permisos de IAM ni de S3.",
        },
      ],
      preguntas: [
        P_REPOSITORIO,
        P_900,
        { p: "¿Por qué no IAM Roles Anywhere?", r: "Exige una PKI propia (E4.3)." },
        P_PDP_PEP,
      ],
    },
    {
      ruta: "codigo/aws/politica-confianza.json.tftpl",
      lenguaje: "json",
      titulo: "Política de confianza del rol",
      enUnaFrase:
        "Es la regla que decide quién puede asumir el rol de conciliación: solo un token del directorio de AndesPay, para la audiencia de AWS y de la identidad exacta del trabajador.",
      comoEs: "una lista de invitados con nombre y apellido, no «cualquiera de la familia».",
      comoEsOrigen: "glosario",
      remedia: ["H1"],
      bloques: [
        {
          desde: 1,
          hasta: 8,
          titulo: "Quién puede pedir el rol y con qué operación",
          texto:
            "Es una plantilla: los textos entre `${...}` son huecos que Terraform rellena desde `01_federacion.tf`. La regla permite (`Allow`) una sola operación, cambiar un token por credenciales temporales, y solo a identidades que vengan del proveedor registrado, es decir, de Entra ID.",
          detalle:
            "`Principal.Federated` apunta al proveedor OIDC creado en `01_federacion.tf`; `Action` es `sts:AssumeRoleWithWebIdentity`. El `Sid` es solo un nombre legible: «SoloElTrabajadorDeConciliacionDeAzure». Es el entregable que pide el caso: la política de confianza del rol en la nube secundaria, en código.",
        },
        {
          desde: 9,
          hasta: 17,
          titulo: "Las dos condiciones: audiencia y sujeto exactos",
          texto:
            "Aquí está el corazón de la federación. El token debe cumplir **dos** condiciones a la vez: la [[Audiencia]] (`aud`) tiene que ser la dedicada a AWS y el [[Sujeto]] (`sub`) tiene que ser el identificador del trabajador de conciliación. Si falla una, no hay credenciales.",
          detalle:
            "`StringEquals` es igualdad exacta: no hay comodines de identidad ([[Sin comodines]]), como exige E3.4. Es lo que rechaza el caso C2 de la prueba: otra identidad administrada de AndesPay, con la audiencia correcta, pero con otro sujeto.",
        },
      ],
      preguntas: [P_PDP_PEP],
    },
    {
      ruta: "codigo/aws/federacion.auto.tfvars.json",
      lenguaje: "json",
      titulo: "Valores de las variables",
      enUnaFrase:
        "Es la hoja de datos que rellena las variables de `00_base.tf`; la leen por igual Terraform y la prueba de federación, para que ambos trabajen con los mismos valores.",
      comoEs: "la ficha con los datos que se copian en los espacios en blanco de un formulario.",
      comoEsOrigen: "nuevo",
      remedia: [],
      bloques: [
        {
          desde: 1,
          hasta: 11,
          titulo: "Los datos que completan el plano",
          texto:
            "Cada línea le da valor a una variable de `00_base.tf`. Las tres primeras son las de la federación: directorio de Entra ID, audiencia (`api://andespay-aws-conciliacion`) y sujeto del trabajador. Siguen la cuenta y el rol del banco, el rol de la cuenta de auditoría y los datos de la red. Terraform carga este archivo solo, por llamarse `.auto.tfvars.json`.",
          detalle:
            "Todos los identificadores son **ficticios** (lo declara el encabezado de `00_base.tf`). No hay ningún secreto: son identificadores, no claves. `pruebas/federacion.py` lee este mismo archivo para construir sus tokens.",
        },
      ],
      preguntas: [],
    },
    {
      ruta: "codigo/aws/02_intercambio.tf",
      lenguaje: "hcl",
      titulo: "Bucket de intercambio con el banco",
      enUnaFrase:
        "Deja el bucket donde AndesPay y el banco intercambian archivos privado, cifrado y alcanzable solo por enlace privado, con una única excepción acotada para el banco.",
      comoEs: "una bodega arrendada donde se guardan cajas.",
      comoEsOrigen: "glosario",
      remedia: ["H5", "H6"],
      bloques: [
        {
          desde: 1,
          hasta: 8,
          titulo: "Encabezado: qué remedia",
          texto:
            "Comentario inicial. El problema del caso: el almacén de objetos acepta tráfico desde internet y no hay puntos de enlace privados. La solución: un [[Bucket]] privado, cifrado y alcanzable solo por enlace privado.",
          detalle:
            "Requerimiento 5 y decisión D-09. El encabezado declara además H5 y H6 «en lo que toca a AWS». Ítems SE:06 (red), SE:07 (cifrado) y SE:04 (segmentación). Controles NIST SP 800-53 Rev. 5: SC-7 (protección de límites), SC-8 (confidencialidad en tránsito) y SC-28 (protección de la información en reposo).",
        },
        {
          desde: 9,
          hasta: 25,
          titulo: "Clave de cifrado propia de AndesPay",
          texto:
            "Crea la clave con la que se cifran los archivos del bucket. Es una [[Clave del cliente (CMK)]]: la controla AndesPay, no el proveedor. Tiene activada la rotación automática.",
          detalle:
            "La política de la clave deja la **administración** en la propia cuenta. El **uso** (cifrar y descifrar) se concede en las políticas de cada rol, en `01_federacion.tf`, nunca con comodines de principal. Ítem SE:07.",
        },
        {
          desde: 26,
          hasta: 33,
          titulo: "El bucket y cuatro excepciones justificadas",
          texto:
            "Crea el bucket `andespay-intercambio-bancario`. Las líneas `#checkov:skip` no cambian el bucket: son notas para el analizador Checkov. Cada una dice «este control no se aplica aquí» y explica por qué.",
          detalle:
            "Las cuatro excepciones: registro de accesos (lo cubren los eventos de datos de CloudTrail), replicación entre regiones (fuera de alcance: el banco conserva el original; costo, SE:12), ciclo de vida (pendiente de la política de retención del contrato, que el caso no informa) y notificaciones de eventos (la detección va por CloudTrail). Aparecen en la sección «Excepciones justificadas del diseño» de `validacion.txt`.",
        },
        {
          desde: 34,
          hasta: 47,
          titulo: "Bloqueo de acceso público y versiones",
          texto:
            "El primer recurso activa los cuatro seguros que impiden hacer público el bucket, incluso por error. El segundo activa el control de versiones: el bucket conserva las versiones anteriores de cada archivo.",
          detalle:
            "Los cuatro ajustes en `true` bloquean tanto las listas de acceso públicas como las políticas públicas. En `validacion.txt`, el estado actual del caso falla justamente estos controles: CKV2_AWS_6 (bloqueo de acceso público) y CKV_AWS_21 (versiones).",
        },
        {
          desde: 48,
          hasta: 58,
          titulo: "Cifrado por defecto con la clave propia",
          texto:
            "Todo archivo que se guarda en el bucket queda cifrado automáticamente con la clave de AndesPay creada más arriba.",
          detalle:
            "`sse_algorithm = aws:kms` con la clave `aws_kms_key.intercambio`. Es SC-28 (protección en reposo). El estado actual falla el control equivalente de Checkov: CKV_AWS_145.",
        },
        {
          desde: 59,
          hasta: 75,
          titulo: "Dos puntos de enlace privados",
          texto:
            "Un [[Punto de enlace privado]] permite llegar al bucket por la red privada, sin pasar por internet. Hay dos: uno de **interfaz** (PrivateLink), que es el que se alcanza desde fuera de la VPC y sirve al trabajador de Azure que llega por la [[VPN]]; y uno **gateway**, para la Lambda que corre dentro de la VPC.",
          detalle:
            "Es SE:06 y SC-7. El gateway no tiene costo por hora. El de interfaz sí, y junto con la VPN es el compromiso que se acepta en el pilar de costos: unos USD 220 al mes a precios de lista (E2, E3.4).",
        },
        {
          desde: 76,
          hasta: 91,
          titulo: "Política del bucket (1): sin TLS no entra nadie",
          texto:
            "Empieza la política del bucket, que es quien hace cumplir las reglas (el [[PEP]]). La primera regla deniega cualquier solicitud que no venga cifrada con TLS. En AWS, una denegación explícita gana sobre cualquier permiso.",
          detalle:
            "Condición `aws:SecureTransport = false` con efecto `Deny` para todos (`Principal = *`) y todas las acciones de S3. Es SC-8, confidencialidad en tránsito.",
        },
        {
          desde: 92,
          hasta: 109,
          titulo: "Política del bucket (2): solo por los enlaces privados",
          texto:
            "La segunda regla deniega todo lo que no llegue por uno de los dos puntos de enlace. La única excepción es el rol del banco, que entrega desde su propia infraestructura.",
          detalle:
            "Las dos condiciones del mismo bloque se cumplen a la vez (Y lógico): se deniega si la solicitud **no** viene de un punto de enlace (`aws:SourceVpce`) **y** quien la hace **no** es el rol del banco (`aws:PrincipalArn`). La excepción del banco está declarada en E3.4.",
        },
        {
          desde: 110,
          hasta: 121,
          titulo: "Política del bucket (3): el banco solo entrega",
          texto:
            "La tercera regla es el único permiso: el rol del banco puede **dejar** archivos en la carpeta `banco/`. No puede leer ni borrar. La última línea obliga a aplicar la política después del bloqueo de acceso público.",
          detalle:
            "Solo `s3:PutObject` sobre `banco/*`, para un rol concreto de una cuenta concreta. E3.4 lo resume así: rol propio, solo escritura en su prefijo, cuenta de origen fija y TLS obligatorio.",
        },
      ],
      preguntas: [
        {
          p: "¿Qué ítem SE respalda eliminar los puntos públicos y qué pilar se perjudica, y en cuánto?",
          r: "SE:06 (red y segmentación). Se perjudica Optimización de costos: unos USD 220 al mes a precios de lista (VPN en Azure USD 0,21/h, en AWS USD 0,05/h, punto de enlace en 2 zonas USD 0,021/h cada una). También Confiabilidad: un componente más antes del cierre de las 06:00, mitigado con dos túneles (E2, E3.4).",
        },
        P_PDP_PEP,
      ],
    },
    {
      ruta: "codigo/aws/03_auditoria.tf",
      lenguaje: "hcl",
      titulo: "Cuenta de auditoría y registros inalterables",
      enUnaFrase:
        "Guarda los registros de AWS en una cuenta separada que solo administra Seguridad, donde nadie puede borrarlos ni cambiarlos durante 400 días.",
      comoEs: "una caja fuerte de otra área: Operaciones deposita, pero no tiene la llave.",
      comoEsOrigen: "glosario",
      remedia: ["H6"],
      bloques: [
        {
          desde: 1,
          hasta: 9,
          titulo: "Encabezado: qué remedia",
          texto:
            "Comentario inicial. Remedia **H6**: la retención no alcanzaba para los 12 meses que exige el banco y los registros no tenían protección contra alteración o borrado. La solución es una cuenta de auditoría separada.",
          detalle:
            "Requerimiento 6 y decisión D-10. Ítems SE:10 (monitoreo) y SE:04 (segmentación). Controles NIST SP 800-53 Rev. 5: [[AU-9]] (protección de la información de auditoría), AU-9(2) (almacenamiento en un sistema físicamente distinto), AU-11 (retención) y AU-12 (generación de registros). También cita NIST SP 800-92 (2006), sobre el ciclo de vida del registro.",
        },
        {
          desde: 10,
          hasta: 16,
          titulo: "La idea central: 400 días sin poder borrar",
          texto:
            "Dos comentarios que explican el diseño antes del código. El bucket de originales vive en la cuenta de auditoría con [[Object Lock (modo cumplimiento)]]: durante 400 días nadie puede borrar ni sobrescribir un registro, ni siquiera el usuario raíz de la cuenta. Y los registros se cifran con una clave propia que Operaciones no puede usar.",
          detalle:
            "Por qué 400: se exigen 365 días (los 12 meses del banco) y se agrega un margen operativo (E3.5). El informe aclara que es una decisión de diseño.",
        },
        {
          desde: 17,
          hasta: 41,
          titulo: "Clave de cifrado de los registros",
          texto:
            "Crea la clave que cifra los registros. Vive en la cuenta de auditoría (línea `provider = aws.auditoria`). Tiene dos reglas: la administra solo esa cuenta, y el servicio [[CloudTrail]] puede usarla para cifrar, pero solo cuando escribe el registro de AndesPay.",
          detalle:
            "La condición `aws:SourceArn = local.trail_arn` limita el permiso de CloudTrail a un único registro (trail). La descripción de la clave cita AU-9 y SC-28. Rotación automática activada.",
        },
        {
          desde: 42,
          hasta: 56,
          titulo: "Número de la cuenta de auditoría y cifrado del bucket",
          texto:
            "Primero le pregunta a AWS el número de la cuenta de auditoría, que se usa en la política de la clave. Después ordena que todo lo que se guarde en el bucket de originales se cifre con esa clave.",
          detalle:
            "En Terraform el orden de los bloques no importa: por eso el cifrado puede aparecer antes que el bucket, que se declara en el bloque siguiente.",
        },
        {
          desde: 57,
          hasta: 66,
          titulo: "El bucket de originales",
          texto:
            "Crea el bucket `andespay-auditoria-cloudtrail` en la cuenta de auditoría, con Object Lock habilitado desde su creación. Igual que en el bucket de intercambio, las líneas `#checkov:skip` son excepciones justificadas para el analizador.",
          detalle:
            "Las cuatro justificaciones: registrar sus accesos en sí mismo crearía un ciclo (lo cubre CloudTrail de la cuenta de auditoría); Object Lock ya impide borrar y la replicación queda fuera de alcance por costo; no hay ciclo de vida que borre antes de 400 días; y la integridad se verifica con `validate-logs`, no con notificaciones.",
        },
        {
          desde: 67,
          hasta: 81,
          titulo: "Bloqueo de acceso público y versiones",
          texto:
            "Los mismos cuatro seguros contra el acceso público que en el bucket de intercambio, y el control de versiones activado.",
          detalle: "Aquí las versiones no son opcionales: el comentario del código indica que son un requisito de Object Lock.",
        },
        {
          desde: 82,
          hasta: 92,
          titulo: "Object Lock: modo cumplimiento, 400 días",
          texto:
            "Es el recurso clave del archivo. Todo registro que entra al bucket queda bloqueado por 400 días: es un [[Archivo inmutable]]. No se puede borrar ni sobrescribir antes de ese plazo.",
          detalle:
            "`mode = COMPLIANCE` es el modo cumplimiento: no lo puede levantar ni el usuario raíz. `days = 400` cubre los 12 meses del banco más el margen. Controles AU-9 y AU-11. Ojo para la defensa: E7.2 declara que AU-11 solo se examinó en el código, porque nada de esto se desplegó.",
        },
        {
          desde: 93,
          hasta: 108,
          titulo: "Política del bucket (1): CloudTrail comprueba el bucket",
          texto:
            "Empieza la política del bucket de originales. La idea general: solo el servicio CloudTrail, y solo para el registro de AndesPay, puede escribir aquí. La primera regla le permite a CloudTrail comprobar los permisos del bucket antes de escribir.",
          detalle: "Acción `s3:GetBucketAcl`, limitada con `aws:SourceArn` al registro `andespay-auditoria`.",
        },
        {
          desde: 109,
          hasta: 132,
          titulo: "Política del bucket (2): solo escribir, y siempre con TLS",
          texto:
            "La segunda regla deja a CloudTrail **escribir** los registros, únicamente en la carpeta que corresponde a la cuenta de conciliación. La tercera deniega cualquier conexión sin TLS. No hay ninguna regla que permita a otra identidad escribir.",
          detalle:
            "La ruta permitida es `AWSLogs/<cuenta de conciliación>/*`. Las condiciones exigen que el dueño del bucket quede con control total del archivo (`bucket-owner-full-control`) y que el origen sea el registro de AndesPay.",
        },
        {
          desde: 133,
          hasta: 159,
          titulo: "El registro de CloudTrail y los eventos de administración",
          texto:
            "Crea el registro `andespay-auditoria`: la «cámara» que anota lo que pasa en la cuenta de conciliación. Guarda los originales en el bucket de auditoría, cifrados con la clave propia, y cubre todas las regiones. El primer selector registra los eventos de administración: quién cambió qué.",
          detalle:
            "`enable_log_file_validation = true` genera archivos de resumen firmados. Con ellos y el comando `aws cloudtrail validate-logs` ([[validate-logs]]) se demuestra al banco que ningún registro fue alterado (pregunta 3 del banco). Las dos excepciones de Checkov se explican en el código: la consulta y las alertas se hacen en Log Analytics, no en CloudWatch ni con un tema SNS. En el estado actual, Checkov marca estas mismas faltas: CKV_AWS_36 (validación), CKV_AWS_35 (cifrado) y CKV_AWS_67 (todas las regiones).",
        },
        {
          desde: 160,
          hasta: 181,
          titulo: "Eventos de datos del bucket de intercambio y salidas",
          texto:
            "El segundo selector registra los eventos de **datos**: quién leyó o escribió cada archivo del bucket de intercambio. Así queda rastro de cada acceso a los archivos de conciliación. Las dos últimas líneas publican dos identificadores (el rol de conciliación y el proveedor de identidad) para usarlos fuera del módulo.",
          detalle:
            "Los tres filtros se cumplen a la vez: categoría `Data`, tipo `AWS::S3::Object` y ruta que empieza con el bucket de intercambio. Coincide con E3.5: «CloudTrail (eventos de datos S3 seleccionados)». Es AU-12. `depends_on` hace que el registro se cree después de la política del bucket, porque sin ella CloudTrail no podría escribir.",
        },
      ],
      preguntas: [
        {
          p: "¿Qué controles AC, IA y AU sustentan la auditoría y cómo demuestra que el registro no se alteró?",
          r: "AC-2 y AC-6(7) (cuentas y revisión de privilegios), IA-2(1) e IA-5 (MFA y autenticadores), AU-6 (revisión y reporte), AU-9 y AU-9(3) (protección criptográfica de la información de auditoría), AU-11 (retención). Integridad: huella SHA-256 por hora sellada en almacenamiento inmutable; en AWS, `aws cloudtrail validate-logs` sobre los resúmenes firmados y Object Lock en modo cumplimiento. La prueba P-07 encontró 1 hora alterada de 1.828 (E6.3, E6.5).",
        },
        {
          p: "¿Qué controles no evaluaron?",
          r: "CP-9 y SC-8; AU-11 solo se examinó en el código (E7.2).",
        },
      ],
    },
  ],
};
