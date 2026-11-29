// Explicaciones del módulo de pruebas del Caso 1 · AndesPay.
// Los rangos «desde/hasta» son líneas de los archivos de src/data/andespay/fuentes/.
const P_REPOSITORIO = {
  p: "Si mañana se filtra el repositorio de pipelines, ¿qué puede hacer el atacante y qué no?",
  r: "No encuentra claves: los pipelines usan credenciales federadas por ambiente y la clave IAM se elimina. No puede pedir un token para la audiencia de AWS, porque Entra ID solo lo emite a la identidad administrada del trabajador (la aplicación exige asignación de rol). Si fabrica un token con su propia clave, STS lo rechaza por la firma (caso C6). Lo que sí puede: proponer un cambio malicioso al código, que queda detenido por la aprobación obligatoria del ambiente de producción (E5.7, prueba de federación).",
};

export default {
  id: "pruebas",
  titulo: "Pruebas",
  resumen:
    "Son las comprobaciones que respaldan el código sin desplegar nada en la nube. Un guion revisa el Terraform en tres capas (formato y esquema, análisis de seguridad con Checkov y prueba de la federación) y guarda todo en `validacion.txt`. La prueba de la federación fabrica siete tokens, uno legítimo y seis de ataque, y comprueba que la política de confianza solo deja pasar al legítimo.",
  comoEs: "una casa: revisar el plano, probar una maqueta y construir de verdad solo una pieza.",
  comoEsOrigen: "glosario",
  comoLeerValidacion: [
    "**Encabezado (3 líneas).** Dice qué es el archivo, cuándo se generó (28-11-2026 19:21) y con qué versión de Terraform (v1.17.2). Sirve para mostrar que la prueba se puede repetir y fechar.",
    "**Capa 1 · Validación de esquema.** Hay un bloque por módulo (`aws`, `azure`, `entra` y `antes`) con cuántos archivos y líneas tiene y qué proveedor oficial se usó. Busca dos frases en cada uno: «Formato correcto.» (salida de `terraform fmt -check`) y «Success! The configuration is valid.» (salida de `terraform validate`). Significan que el código está bien escrito y que cada recurso y argumento existe. No significan que sea seguro ni que esté desplegado.",
    "**Capa 2 · Tabla de Checkov.** Tres columnas por módulo: controles aprobados, fallidos y omitidos. Se lee como un contraste: `antes` (el estado actual del caso) tiene 40 fallidos; `aws` y `azure` (el diseño) tienen 0. Los omitidos (10 en `aws` y 6 en `azure`, 16 en total) son las excepciones que el grupo justificó. `entra` no aparece porque Checkov no tiene controles para ese proveedor: solo lo cubre la capa 1.",
    "**Capa 2 · «Controles que falla el estado actual».** Cada línea tiene tres partes: el código del control de Checkov, el recurso que lo incumple y la descripción en inglés. Varias corresponden a hallazgos del caso: por ejemplo, `CKV_AWS_273` sobre `aws_iam_user.integracion_azure` es el usuario con clave fija de H1, y `CKV_AWS_36` sobre `aws_cloudtrail.plataforma` es la falta de validación de integridad de H6.",
    "**Capa 2 · «Excepciones justificadas del diseño».** Cada línea es un control que el diseño decide no aplicar, seguido de su motivo. El texto sale de los comentarios `#checkov:skip` del propio código. Un mismo control puede aparecer dos veces con motivos distintos, porque se omite en dos recursos (por ejemplo, `CKV_AWS_144` en los dos buckets de AWS).",
    "**Capa 3 · Cabecera de la prueba de federación.** Indica qué política se evaluó (`politica-confianza.json.tftpl`, 1 regla) y muestra sus condiciones ya rellenadas: la audiencia `api://andespay-aws-conciliacion` y el sujeto del trabajador de conciliación. Es la misma política que usa Terraform.",
    "**Capa 3 · Tabla de casos.** Columnas: caso, lo esperado, lo observado y si ambos coinciden («Conforme»). Debajo de cada caso, la flecha `→` da el motivo que entregó la simulación. Solo C1 debe decir «permite»; de C2 a C7, «deniega». La línea final, «7 de 7 casos conformes», es la cifra que cita el informe (Tabla 16). Recuerda el límite: es una simulación de la lógica de STS, no STS.",
  ],
  archivos: [
    {
      ruta: "codigo/pruebas/federacion.py",
      lenguaje: "python",
      titulo: "Prueba de la federación con tokens firmados",
      enUnaFrase:
        "Imita en el computador la revisión que hace AWS STS y le presenta siete tokens para comprobar que la política de confianza acepta solo al trabajador de conciliación.",
      comoEs:
        "un simulacro en la puerta de un evento: se presentan siete pases, uno bueno y seis con trampa, para ver si el guardia solo deja entrar al bueno.",
      comoEsOrigen: "nuevo",
      remedia: ["H1"],
      bloques: [
        {
          desde: 1,
          hasta: 23,
          titulo: "Qué hace la prueba y cuál es su límite",
          texto:
            "Es un texto explicativo, no código que se ejecute. Dice que la prueba reproduce, sin cuentas en la nube, las cinco revisiones que hace [[STS]] cuando alguien presenta un token: que el emisor esté registrado, que la firma sea válida, que el token esté vigente, que la audiencia esté en la lista y que se cumpla la política de confianza del rol.",
          detalle:
            "Dos ideas para la defensa. Primera: la política y los valores se leen de los **mismos archivos** que usa Terraform, así que si alguien cambia la política, la prueba evalúa la versión nueva. Segunda, el límite declarado: «es una simulación de la lógica de STS, no STS». Prueba que las condiciones escritas aceptan solo lo que deben aceptar. Corresponde al requerimiento 1 y a H1.",
        },
        {
          desde: 24,
          hasta: 43,
          titulo: "Herramientas y datos de partida",
          texto:
            "Carga las bibliotecas necesarias: `jwt` para crear y verificar tokens, y `cryptography` para generar claves. Después lee `federacion.auto.tfvars.json` (el mismo archivo de valores de Terraform) y arma la dirección del [[Emisor]] y el identificador del proveedor registrado en AWS.",
          detalle:
            "`CUENTA = 111122223333` es una cuenta ficticia. `DURACION = 900` son los segundos de sesión que se piden (D-08). La dirección del emisor se arma igual que en `aws/00_base.tf`: `sts.windows.net/` más el identificador del directorio.",
        },
        {
          desde: 44,
          hasta: 53,
          titulo: "Rellenar la plantilla de la política de confianza",
          texto:
            "Abre `politica-confianza.json.tftpl` y reemplaza cada hueco `${...}` por su valor, igual que haría Terraform. El resultado es la [[Política de confianza]] completa, lista para evaluar.",
          detalle:
            "Los cuatro huecos son los mismos que rellena `aws/01_federacion.tf`: proveedor, emisor, audiencia y sujeto. Por eso la cabecera de la prueba en `validacion.txt` puede mostrar las condiciones con los valores reales.",
        },
        {
          desde: 54,
          hasta: 67,
          titulo: "Dos pares de claves: Entra ID y un atacante",
          texto:
            "Genera dos claves para firmar tokens. Una hace el papel de Entra ID, el emisor legítimo. La otra es de un atacante. Luego anota lo que AWS conocería del proveedor registrado: su dirección, la audiencia aceptada y la clave **pública** de Entra ID, que sirve para comprobar firmas.",
          detalle:
            "`PROVEEDORES` equivale al recurso `aws_iam_openid_connect_provider` de `aws/01_federacion.tf`. La clave del atacante no está en esa lista: de ahí sale el rechazo del caso C6. Las claves se generan de nuevo en cada ejecución.",
        },
        {
          desde: 68,
          hasta: 75,
          titulo: "Función que fabrica un token",
          texto:
            "Crea un [[Token (JWT)]] firmado con los datos que se le pidan. Por defecto lo firma con la clave de Entra ID y le da una hora de vigencia. Los casos de prueba la usan para fabricar tanto el token bueno como los malos.",
          detalle:
            "Cada caso puede cambiar cualquier campo: por ejemplo, C5 reemplaza el vencimiento (`exp`) por uno ya pasado y C6 cambia la clave de firma. El algoritmo es RS256.",
        },
        {
          desde: 76,
          hasta: 87,
          titulo: "Función que revisa las condiciones de la política",
          texto:
            "Recorre las condiciones de la política y compara cada una con lo que trae el token. Si un valor no coincide exactamente, responde que no se cumple e indica cuál campo falló.",
          detalle:
            "Solo entiende el operador `StringEquals`, que es el único que usa la política. Si alguien agregara otro operador, la función responde «operador no soportado por la prueba» y deniega, en vez de dejar pasar algo que no sabe evaluar.",
        },
        {
          desde: 88,
          hasta: 99,
          titulo: "El STS simulado (1): ¿quién emitió el token?",
          texto:
            "Aquí empieza la función que imita a STS. Lee el token sin confiar todavía en él y mira quién dice haberlo emitido. Si ese emisor no está registrado, rechaza de inmediato. Después busca la clave pública con que debería estar firmado; si no la conoce, también rechaza.",
          detalle:
            "Es la revisión 1 de la lista inicial. Aquí cae el caso C4 (otro directorio de Entra ID), con el motivo «InvalidIdentityToken: emisor no registrado».",
        },
        {
          desde: 100,
          hasta: 111,
          titulo: "El STS simulado (2): firma, vigencia, audiencia y duración",
          texto:
            "Comprueba la [[Firma]] con la clave pública del emisor y que el token no esté vencido. Luego revisa que la [[Audiencia]] esté en la lista del proveedor y que la duración pedida esté entre 900 y 3600 segundos.",
          detalle:
            "La línea 101 es la que explica el caso C7: si el token trae el campo «azp», STS lo usa como audiencia en lugar de «aud». Aquí caen C5 (vencido), C6 (firma que no corresponde) y C3 y C7 (audiencia no registrada). El rango 900 a 3600 coincide con la sesión de 900 s (D-08) y con el `max_session_duration` del rol.",
        },
        {
          desde: 112,
          hasta: 122,
          titulo: "El STS simulado (3): la política de confianza",
          texto:
            "Último paso. Busca en la política una regla que permita la operación para ese proveedor y evalúa sus condiciones. Si se cumplen, entrega [[Credenciales temporales]]. Si no, responde «AccessDenied» con el motivo.",
          detalle:
            "Aquí cae el caso C2: el token es auténtico y la audiencia es correcta, pero el [[Sujeto]] es otro. Si ninguna regla calza, la respuesta por defecto es denegar.",
        },
        {
          desde: 123,
          hasta: 133,
          titulo: "Casos C1 a C3: el legítimo, otra identidad y otra audiencia",
          texto:
            "**C1** es el caso normal: el trabajador de conciliación, con un token para la audiencia de AWS. Se espera que **permita**. **C2** es otra identidad administrada de AndesPay (la API de autorización) con la misma audiencia: se espera que **deniegue**, porque el sujeto no es el del trabajador. **C3** es un token del trabajador, pero emitido para Microsoft Graph y reutilizado contra AWS: se espera que **deniegue**, porque esa audiencia no está registrada.",
          detalle:
            "En `validacion.txt`: C1 «credenciales temporales por 900 s»; C2 «AccessDenied: condición sub no se cumple»; C3 «InvalidIdentityToken: audiencia no registrada (https://graph.microsoft.com)». C2 demuestra que la política nombra una identidad exacta ([[Sin comodines]]): ni siquiera otra carga legítima de AndesPay entra.",
        },
        {
          desde: 134,
          hasta: 142,
          titulo: "Casos C4 a C7: otro directorio, vencido, falsificado y versión 2",
          texto:
            "**C4**: token de otro directorio de Entra ID; se deniega porque ese emisor no está registrado. **C5**: token del trabajador ya vencido, como si lo hubieran robado de un registro antiguo; se deniega por vencido. **C6**: el atacante fabrica un token con todos los datos correctos, pero firmado con su propia clave; se deniega porque la firma no corresponde. **C7**: token versión 2, que trae el campo «azp»; se deniega porque STS toma ese campo como audiencia y no está registrado.",
          detalle:
            "Motivos en `validacion.txt`: C4 «emisor no registrado», C5 «ExpiredTokenException: token vencido», C6 «la firma no corresponde a las claves del emisor», C7 «audiencia no registrada (c11e0000-…)». **C6** es la respuesta a la pregunta 1 del banco: el escenario es el repositorio de pipelines filtrado. **C7** justifica una decisión del diseño: la aplicación de Entra ID fija el [[Token versión 1]], que no trae «azp».",
        },
        {
          desde: 143,
          hasta: 160,
          titulo: "Ejecutar los casos y escribir el resultado",
          texto:
            "Imprime la cabecera (fecha, política evaluada y sus condiciones) y luego pasa cada token por el STS simulado. Por cada caso escribe lo esperado, lo observado, si coinciden y el motivo. Al final cuenta cuántos casos fueron conformes.",
          detalle:
            "Es lo que se ve en la capa 3 de `validacion.txt`: «Resultado: 7 de 7 casos conformes». Si un solo caso no coincide con lo esperado, el programa termina con error (código de salida 1). El informe cita el resultado en la Tabla 16 (E5.7).",
        },
      ],
      preguntas: [
        P_REPOSITORIO,
        {
          p: "¿Por qué 900 segundos?",
          r: "Es el mínimo que admite STS; reduce la ventana si se roban las credenciales; el SDK las renueva (D-08).",
        },
      ],
    },
    {
      ruta: "codigo/validar.sh",
      resultado: "codigo/validacion.txt",
      lenguaje: "bash",
      titulo: "Guion de validación",
      enUnaFrase:
        "Ejecuta una tras otra las tres capas de validación del código y guarda toda la salida en `validacion.txt`, que es la evidencia que va en el Anexo B.",
      comoEs:
        "una lista de chequeo que se recorre siempre en el mismo orden y deja un acta escrita de cada revisión.",
      comoEsOrigen: "nuevo",
      remedia: [],
      bloques: [
        {
          desde: 1,
          hasta: 9,
          titulo: "Encabezado: qué valida",
          texto:
            "Comentario que explica el guion: valida las políticas en código del caso y guarda la prueba de esa validación. Todo se hace sin cuentas en la nube. La primera vez necesita internet para bajar los proveedores y las herramientas; después funciona sin conexión.",
          detalle:
            "El comentario cuenta **cuatro** capas, pero la cuarta (la auditoría) se ejecuta aparte, con `../auditoria/ejecutar.sh`. Este guion ejecuta **tres**, que son las que describe el Anexo B: `terraform fmt` y `validate`, Checkov y la prueba de la federación. Ninguna despliega nada.",
        },
        {
          desde: 10,
          hasta: 15,
          titulo: "Preparación: dónde están las herramientas",
          texto:
            "Se ubica en la carpeta del código y busca el programa `terraform` en dos carpetas de herramientas del proyecto; si no está en ninguna, usa el instalado en el computador. También deja preparada la forma de llamar a Checkov.",
          detalle:
            "`set -uo pipefail` hace que el guion avise si usa una variable sin definir o si falla un paso intermedio de una cadena de comandos. Checkov se ejecuta con `uv run --with checkov`, sin instalarlo de forma permanente.",
        },
        {
          desde: 16,
          hasta: 33,
          titulo: "Capa 1: formato y esquema con Terraform",
          texto:
            "Escribe el título y la fecha, y recorre los cuatro módulos: `aws`, `azure`, `entra` y `antes`. En cada uno ejecuta dos comandos de [[Terraform]]: `fmt -check`, que revisa que el código esté bien formateado, y `validate`, que revisa la sintaxis y que cada recurso y argumento exista en el proveedor oficial.",
          detalle:
            "Es la capa que produce «Formato correcto.» y «Success! The configuration is valid.» en `validacion.txt`. Límite que hay que saber decir: validar el esquema no demuestra que el diseño funcione en Azure ni en AWS; solo que está bien escrito.",
        },
        {
          desde: 34,
          hasta: 46,
          titulo: "Capa 2: Checkov, tabla de aprobados, fallidos y omitidos",
          texto:
            "Checkov es un analizador de seguridad independiente: lee el código y lo compara con una lista de controles. El guion lo pasa por tres módulos y resume cada uno en una fila con sus controles aprobados, fallidos y omitidos. Lo esperado está escrito en la salida: el estado actual falla controles; el diseño no falla ninguno.",
          detalle:
            "Resultado en `validacion.txt`: `antes` 21 aprobados y 40 fallidos; `aws` 74 aprobados, 0 fallidos y 10 omitidos; `azure` 20, 0 y 6. El módulo `entra` no se analiza porque Checkov no tiene controles para el proveedor `azuread`; se cubre con la capa 1. El informe lo resume así: 40 controles fallidos antes, 0 en el diseño, con 16 excepciones justificadas.",
        },
        {
          desde: 47,
          hasta: 56,
          titulo: "Capa 2: qué falla el estado actual y qué excepciones tiene el diseño",
          texto:
            "Dos listas de respaldo para la tabla. La primera muestra, uno por uno, los controles que falla el estado actual (`antes`) en los recursos ligados a hallazgos del caso: el usuario IAM y su clave, el bucket, el servidor SQL, la cuenta de almacenamiento, los registros, el almacén de claves y CloudTrail. La segunda junta todas las excepciones del diseño con su motivo.",
          detalle:
            "Las excepciones no se escriben a mano en el informe: el guion las extrae de los comentarios `#checkov:skip` de los módulos `aws` y `azure`. Así, toda excepción que aparece en la evidencia está justificada en el propio código.",
        },
        {
          desde: 57,
          hasta: 60,
          titulo: "Capa 3: prueba de la federación y guardado",
          texto:
            "Ejecuta `pruebas/federacion.py`, la prueba con los siete tokens. La última línea toma todo lo que escribieron las tres capas y lo guarda en `validacion.txt`, además de mostrarlo en pantalla.",
          detalle:
            "La prueba se ejecuta con `uv run --with pyjwt --with cryptography`, que trae las dos bibliotecas que necesita. `2>&1 | tee validacion.txt` guarda también los mensajes de error, de modo que el archivo refleja la ejecución completa.",
        },
      ],
      preguntas: [
        {
          p: "¿El laboratorio prueba todo?",
          r: "No: solo las políticas de almacenamiento y la identidad administrada; el resto está validado en código (E5.7, Anexo C).",
        },
      ],
    },
  ],
};
