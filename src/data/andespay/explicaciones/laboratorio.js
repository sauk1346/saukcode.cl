export default {
  id: "laboratorio",
  titulo: "Laboratorio en Azure",
  resumen:
    "Es la única parte del diseño que se instaló en una nube real: la suscripción de estudiante de un integrante, el 28-11-2026, en la región Chile Central. Demuestra dos cosas: que las políticas impiden crear recursos de datos públicos o sin clave del cliente (requerimiento 4), y que la identidad administrada del trabajador de conciliación tiene un solo permiso sobre un solo recurso. Cada prueba deja un archivo de evidencia y, al terminar, todo se elimina.",
  comoEs: "construir de verdad una sola pieza de la casa para comprobar que el plano funciona.",
  comoEsOrigen: "nuevo",
  evidencias: [
    {
      id: "EV-LAB-AZ-00",
      archivo: "laboratorio/evidencia/EV-LAB-AZ-00.txt",
      queMuestra:
        "No estaba planificada. El primer despliegue se intentó con una sesión iniciada sin MFA y Azure rechazó toda creación con el error 401 `RequestDisallowedByAzure`: sin verificación en dos pasos no se administra nada. Respalda el hallazgo H3.",
    },
    {
      id: "EV-LAB-AZ-01",
      archivo: "laboratorio/evidencia/EV-LAB-AZ-01.txt",
      queMuestra:
        "Se intentó crear una cuenta de almacenamiento pública y sin clave del cliente. Azure la rechazó con `RequestDisallowedByPolicy` y citó las dos reglas de AndesPay: la de acceso público (SE:06) y la de cifrado (SE:07).",
    },
    {
      id: "EV-LAB-AZ-02",
      archivo: "laboratorio/evidencia/EV-LAB-AZ-02.txt",
      queMuestra:
        "Se intentó crear una cuenta privada, pero sin clave del cliente. Azure la rechazó citando solo la regla de cifrado (SE:07): la regla de acceso público ya no tenía nada que objetar.",
    },
    {
      id: "EV-LAB-AZ-03",
      archivo: "laboratorio/evidencia/EV-LAB-AZ-03.txt",
      queMuestra:
        "Prueba positiva: se creó una cuenta privada, con TLS 1.2 y cifrada con la clave del cliente usando la identidad administrada. Azure la aceptó (código de salida 0) y devolvió `Disabled`, `TLS1_2` y `Microsoft.Keyvault`. Después se eliminó.",
    },
    {
      id: "EV-LAB-AZ-04",
      archivo: "laboratorio/evidencia/EV-LAB-AZ-04.txt",
      queMuestra:
        "Se pidió a Azure la lista de todos los roles de la identidad administrada. Respondió con una sola fila: «Key Vault Crypto Service Encryption User» sobre el almacén de claves `kv-andespay-rzb0d`. Un rol, un recurso.",
    },
    {
      id: "EV-LAB-AZ-05",
      archivo: "laboratorio/evidencia/EV-LAB-AZ-05.txt",
      queMuestra:
        "Se consultó el registro de actividad del grupo de recursos. Aparecen cuatro eventos `policies/deny/action` con fecha, autor y recurso; dos son los rechazos de las pruebas 1 y 2 (las cuentas `stpublica165700` y `stsincmk165714`). Los rechazos dejan huella con quién y cuándo.",
    },
  ],
  archivos: [
    {
      ruta: "laboratorio/main.tf",
      lenguaje: "hcl",
      titulo: "main.tf · La base del laboratorio",
      enUnaFrase:
        "Declara qué demuestra y qué no demuestra el laboratorio, conecta Terraform con la suscripción y crea el grupo de recursos donde vive todo.",
      comoEs: "el plano de una casa: se revisa antes de construir y se puede repetir igual.",
      comoEsOrigen: "glosario",
      remedia: [],
      bloques: [
        {
          desde: 1,
          hasta: 26,
          titulo: "Qué es, qué demuestra y qué no",
          texto:
            "La cabecera es la parte más importante para la defensa. Dice que el laboratorio es el subconjunto del diseño que cabe en una suscripción «Azure for Students»: el integrante es propietario de la suscripción, pero no administra el directorio, que es de INACAP. **Demuestra** dos cosas: las políticas que impiden desplegar recursos públicos o sin clave del cliente, y la identidad administrada con privilegio mínimo. **No demuestra** grupos de administración, PIM, acceso condicional ni cuentas de emergencia, porque exigen administrar el directorio.",
          detalle:
            "Decisión D-13. Ítems del pilar Seguridad citados: SE:01 (línea base), SE:07 (cifrado) y SE:05 (privilegio mínimo). En el diseño las políticas se asignan al grupo de administración raíz; aquí, a la suscripción, que es el nivel más alto disponible. El mecanismo de herencia es el mismo. Costo esperado: cercano a cero.",
        },
        {
          desde: 27,
          hasta: 44,
          titulo: "Qué herramientas necesita",
          texto:
            "Le indica a [[Terraform]] qué versión mínima usar y qué complementos descargar. Son tres: `azurerm`, que sabe hablar con Azure; `random`, que genera un texto al azar; y `time`, que permite esperar unos segundos entre un paso y otro.",
          detalle:
            "Estos complementos se llaman proveedores (providers). `~> 4.0` significa «cualquier versión 4.x». Según el Anexo C, se ejecutó con Terraform 1.17.2 y azurerm 4.81.0.",
        },
        {
          desde: 45,
          hasta: 55,
          titulo: "Dos datos que se pasan desde fuera",
          texto:
            "Define dos variables: valores que no se escriben fijos en el código. La primera es el identificador de la suscripción donde se despliega, que se entrega al ejecutar. La segunda es la región, con Chile Central como valor por defecto.",
          detalle:
            "Dejar la suscripción como variable evita que su identificador quede escrito en el código. El comentario aclara que la suscripción de estudiante solo admite cinco regiones.",
        },
        {
          desde: 56,
          hasta: 72,
          titulo: "Conectarse a Azure",
          texto:
            "Configura la conexión con la [[Suscripción / cuenta]]. Dos ajustes llaman la atención. Uno le dice a Terraform que no registre servicios por su cuenta, para no pedir permisos que el laboratorio no usa. El otro se refiere al almacén de claves: al destruirlo no se purga, queda «eliminado temporalmente» 7 días, sin costo. La última línea consulta quién está ejecutando Terraform, dato que se usa más adelante para darle permiso sobre las claves.",
          detalle:
            "`resource_provider_registrations = \"none\"` es el ajuste de los servicios. `data` no crea nada: solo lee información que ya existe, en este caso la identidad del integrante que inició sesión.",
        },
        {
          desde: 73,
          hasta: 93,
          titulo: "Etiquetas, sufijo y grupo de recursos",
          texto:
            "Prepara tres cosas. Las etiquetas, que marcan cada recurso con el proyecto, el ambiente y la advertencia `eliminable = \"si\"`. Un sufijo de 5 caracteres al azar, para que el nombre del almacén de claves no choque con otro ya existente. Y el grupo de recursos `rg-andespay-laboratorio`, que es la carpeta de Azure donde queda todo lo del laboratorio.",
          detalle: "Tener todo en un solo grupo de recursos facilita la limpieza y permite filtrar el registro de actividad por ese grupo (prueba 5).",
        },
      ],
      preguntas: [
        {
          p: "¿El laboratorio prueba todo?",
          r: "No: solo las políticas de almacenamiento y la identidad administrada; el resto está validado en código (E5.7, Anexo C).",
        },
      ],
    },
    {
      ruta: "laboratorio/01_politicas.tf",
      lenguaje: "hcl",
      titulo: "01_politicas.tf · Las dos reglas que bloquean",
      enUnaFrase:
        "Define dos reglas que rechazan toda cuenta de almacenamiento pública o sin clave del cliente, y las aplica a la suscripción completa.",
      comoEs: "el reglamento del edificio: rige en todos los pisos, sin preguntar.",
      comoEsOrigen: "glosario",
      remedia: [],
      bloques: [
        {
          desde: 1,
          hasta: 15,
          titulo: "Para qué son y por qué se escribieron a mano",
          texto:
            "Responde el requerimiento 4 del caso: impedir que se desplieguen recursos con acceso público o sin cifrado con clave del cliente. Usa [[Azure Policy]] con el efecto «deny»: Azure rechaza la creación **antes** de que el recurso exista. Se escribieron reglas propias, y no las que Azure trae hechas, para que la regla completa quede a la vista y se pueda explicar en la defensa.",
          detalle:
            "Parte del hallazgo del caso: «La base de datos y el almacén de objetos aceptan tráfico desde internet [...] No hay puntos de enlace privados». En AndesPay las reglas se asignarían primero en modo «audit», para medir el impacto, y después en «deny» (E3.1). El laboratorio las aplica solo a cuentas de almacenamiento, como recurso representativo.",
        },
        {
          desde: 16,
          hasta: 38,
          titulo: "Regla 1 · Sin acceso público",
          texto:
            "La regla tiene forma de «si... entonces». **Si** lo que se quiere crear es una cuenta de almacenamiento **y** su acceso desde la red pública no está deshabilitado, **entonces** se deniega. Hay un detalle fino: si alguien omite esa propiedad, Azure la considera habilitada. Por eso la regla no pregunta «¿está habilitado?», sino «¿es distinto de deshabilitado?», y así también atrapa el valor ausente.",
          detalle:
            "Ítem SE:06 (red). `allOf` exige que se cumplan todas las condiciones de la lista. La condición clave es `publicNetworkAccess notEquals \"Disabled\"`. `policy_type = \"Custom\"` indica que es una definición propia.",
        },
        {
          desde: 39,
          hasta: 60,
          titulo: "Regla 2 · Cifrado con clave del cliente",
          texto:
            "Tiene la misma forma. **Si** es una cuenta de almacenamiento **y** el origen de su clave de cifrado no es Key Vault, **entonces** se deniega. En simple: no basta con que los datos estén cifrados con la clave que administra Microsoft; se exige una [[Clave del cliente (CMK)]], guardada en el almacén de claves de AndesPay.",
          detalle:
            "Ítem SE:07 (cifrado). La condición es `encryption.keySource notEquals \"Microsoft.Keyvault\"`. El valor que se rechaza es `Microsoft.Storage`, que es la clave administrada por Microsoft.",
        },
        {
          desde: 61,
          hasta: 84,
          titulo: "Aplicar las reglas a toda la suscripción",
          texto:
            "Definir una regla no la activa: hay que asignarla a un lugar. Aquí las dos se asignan a la suscripción, que es el nivel más alto disponible, y todos los grupos de recursos que hay debajo las heredan. Eso son las [[Políticas heredadas]] que pide el caso. Cada asignación lleva un mensaje propio, que es el texto que Azure muestra al rechazar. Ese mensaje es el que aparece en las evidencias EV-LAB-AZ-01 y 02.",
          detalle:
            "Los mensajes empiezan con «AndesPay (SE:06)» y «AndesPay (SE:07)». Los nombres de las asignaciones, `andespay-sin-acceso-publico` y `andespay-exigir-cmk`, también se ven en las evidencias.",
        },
      ],
      preguntas: [],
    },
    {
      ruta: "laboratorio/02_identidad_y_clave.tf",
      lenguaje: "hcl",
      titulo: "02_identidad_y_clave.tf · La identidad y su única llave",
      enUnaFrase:
        "Crea la identidad administrada del trabajador de conciliación, el almacén de claves con la clave del cliente y el único permiso que une a ambos.",
      comoEs: "la credencial de un funcionario: se la da la empresa, no la inventa él.",
      comoEsOrigen: "glosario",
      remedia: ["H1", "H4"],
      bloques: [
        {
          desde: 1,
          hasta: 9,
          titulo: "Para qué sirve este archivo",
          texto:
            "Es un entregable que el caso pide de forma literal: la definición de la identidad administrada del lado primario, en código. En AndesPay esa identidad es la que le pide un token a Entra ID para obtener credenciales temporales en AWS, lo que reemplaza a la clave IAM antigua. El laboratorio agrega una demostración: la identidad recibe un único rol sobre un único almacén de claves, y nada más.",
          detalle: "Se relaciona con el requerimiento 1 y el hallazgo H1. El paso hacia AWS (la federación) no se despliega aquí: en el laboratorio solo existe el lado de Azure.",
        },
        {
          desde: 10,
          hasta: 19,
          titulo: "La identidad administrada",
          texto:
            "Crea la [[Identidad administrada]] `id-andespay-conciliacion-lab`. Es una identidad para un programa, no para una persona. Su ventaja es que no tiene contraseña ni secreto: no hay nada que copiar en un pipeline ni que se pueda filtrar. Se adjunta solo al programa autorizado.",
          detalle:
            "Es del tipo «asignada por el usuario»: existe por sí misma, separada del recurso que la usa. El comentario la vincula con H1 (clave sin rotar) y H4 (secretos en los pipelines).",
        },
        {
          desde: 20,
          hasta: 33,
          titulo: "El almacén de claves",
          texto:
            "Crea el Key Vault, la caja fuerte donde se guarda la clave de cifrado. Tiene dos ajustes de seguridad. El primero hace que el acceso se controle con roles, igual que en el resto de Azure. El segundo es la protección contra purga: aunque alguien borre el almacén, no se puede destruir de forma definitiva durante 7 días. Azure exige esa protección para usar una clave como clave del cliente.",
          detalle:
            "`rbac_authorization_enabled = true` es la autorización por roles (RBAC). `purge_protection_enabled = true` y `soft_delete_retention_days = 7` son la protección contra purga. El nombre usa el sufijo al azar de `main.tf`; en la ejecución real quedó como `kv-andespay-rzb0d`.",
        },
        {
          desde: 34,
          hasta: 49,
          titulo: "Permiso para quien crea la clave, y una espera",
          texto:
            "Aquí hay una lección que suele preguntarse. Ser propietario de la suscripción **no** da acceso a las claves que hay dentro del almacén. Administrar el almacén y usar su contenido son permisos separados. Por eso quien ejecuta Terraform se asigna un rol específico para poder crear la clave. Después el código espera 90 segundos, porque los roles tardan en hacerse efectivos y sin esa pausa la creación puede fallar.",
          detalle:
            "Es la separación entre plano de gestión y plano de datos. El rol es «Key Vault Crypto Officer», con alcance solo sobre este almacén. `time_sleep` con `create_duration = \"90s\"` es la pausa; sin ella el error sería «Forbidden».",
        },
        {
          desde: 50,
          hasta: 58,
          titulo: "La clave del cliente",
          texto:
            "Crea la clave `cmk-almacenamiento` dentro del almacén. Es la clave con la que se protegerá el cifrado de la cuenta de almacenamiento de la prueba 3. Solo se le permiten dos operaciones: envolver y desenvolver otra clave. No sirve para firmar ni para nada más.",
          detalle:
            "Clave RSA de 2.048 bits con `key_opts = [\"wrapKey\", \"unwrapKey\"]`. `depends_on` obliga a Terraform a crearla después de la espera de 90 segundos.",
        },
        {
          desde: 59,
          hasta: 67,
          titulo: "El único permiso de la identidad",
          texto:
            "Este es el bloque que demuestra el privilegio mínimo. Le da a la identidad administrada un solo [[Rol]], «Key Vault Crypto Service Encryption User», y solo sobre este almacén. Con él puede usar la clave para envolver y desenvolver. No puede leer secretos, crear claves ni administrar el almacén. La evidencia EV-LAB-AZ-04 comprueba que no tiene ningún otro permiso.",
          detalle: "`scope` es el alcance: el identificador del almacén de claves, no el grupo de recursos ni la suscripción. Mientras más pequeño el alcance, menor el daño si la identidad se usa mal.",
        },
        {
          desde: 68,
          hasta: 73,
          titulo: "Datos que se entregan al terminar",
          texto:
            "Publica cinco datos del despliegue: el grupo de recursos, el identificador de la identidad, su identificador como principal, la dirección del almacén de claves y el nombre de la clave. El programa `probar.sh` los lee para armar sus comandos, de modo que nadie tiene que copiarlos a mano.",
          detalle: "En Terraform se llaman salidas (`output`). `probar.sh` las obtiene con `terraform output -raw`.",
        },
      ],
      preguntas: [
        {
          p: "Si mañana se filtra el repositorio de pipelines, ¿qué puede hacer el atacante y qué no?",
          r: "No encuentra claves: los pipelines usan credenciales federadas por ambiente y la clave IAM se elimina. No puede pedir un token para la audiencia de AWS, porque Entra ID solo lo emite a la identidad administrada del trabajador (la aplicación exige asignación de rol). Si fabrica un token con su propia clave, STS lo rechaza por la firma (caso C6). Lo que sí puede: proponer un cambio malicioso al código, que queda detenido por la aprobación obligatoria del ambiente de producción (E5.7, prueba de federación).",
        },
      ],
    },
    {
      ruta: "laboratorio/probar.sh",
      lenguaje: "bash",
      titulo: "probar.sh · Las cinco pruebas y su evidencia",
      enUnaFrase:
        "Ejecuta cinco pruebas contra Azure y guarda un archivo de evidencia por cada una, con lo esperado y lo que Azure respondió de verdad.",
      comoEs: "empujar cada puerta después de instalar las cerraduras y anotar en un acta cuál abrió y cuál no.",
      comoEsOrigen: "nuevo",
      remedia: [],
      bloques: [
        {
          desde: 1,
          hasta: 10,
          titulo: "Qué hace y qué deja escrito",
          texto:
            "Se ejecuta después de desplegar el laboratorio y con la sesión de Azure iniciada. Sin argumentos corre las cinco pruebas; con un número corre solo esa. Cada prueba deja un archivo `EV-LAB-AZ-0N.txt` con fecha, objetivo, comando, resultado esperado, resultado observado y código de salida. Ten presente que la evidencia EV-LAB-AZ-00 no sale de este programa: es el hallazgo no planificado del primer despliegue sin MFA.",
          detalle: "`az` es la herramienta de línea de comandos de Azure (Azure CLI). En los archivos solo se enmascara el identificador de la suscripción.",
        },
        {
          desde: 11,
          hasta: 24,
          titulo: "Preparación: reunir los datos",
          texto:
            "Junta todo lo que las pruebas necesitan. Le pregunta a Azure cuál es la suscripción y el usuario de la sesión. Le pide a Terraform los datos del despliegue: grupo de recursos, identidad, almacén de claves y nombre de la clave. También arma un sufijo con la hora, para que cada cuenta de prueba tenga un nombre distinto.",
          detalle:
            "Aquí se usa `set -uo pipefail` sin la opción `-e`: el programa **no** se detiene cuando un comando falla. Es intencional, porque en las pruebas 1 y 2 se espera que Azure rechace el comando. El sufijo `date +%H%M%S` explica nombres como `stpublica165700`.",
        },
        {
          desde: 25,
          hasta: 48,
          titulo: "Las dos funciones que escriben la evidencia",
          texto:
            "Define dos ayudantes. `enmascarar` reemplaza el identificador de la suscripción por el texto `<suscripcion>`. `evidencia` es el corazón del programa: recibe el nombre de la prueba, el objetivo, el resultado esperado y un comando; ejecuta el comando, captura todo lo que responde y su código de salida, y lo guarda en el archivo con un formato fijo. Así todas las evidencias se leen igual.",
          detalle:
            "El código de salida es un número que deja todo comando: 0 significa que terminó bien y cualquier otro valor, que falló. En las evidencias 01 y 02 vale 1 (rechazado) y en la 03, 0 (creado). La función siempre devuelve 0 para que el programa siga con la prueba siguiente.",
        },
        {
          desde: 49,
          hasta: 57,
          evidencia: "laboratorio/evidencia/EV-LAB-AZ-01.txt",
          titulo: "Prueba 1 · Cuenta pública y sin clave del cliente",
          texto:
            "Intenta crear una cuenta de almacenamiento con el acceso público habilitado y sin indicar ninguna clave propia. Es el peor caso: incumple las dos reglas. Lo esperado es que Azure la rechace y nombre las dos asignaciones de AndesPay. La evidencia **EV-LAB-AZ-01** lo confirma: código de salida 1, error `RequestDisallowedByPolicy` y los dos mensajes, SE:06 y SE:07.",
          detalle: "El comando usa `--public-network-access Enabled`. En la evidencia se ve el valor evaluado por cada regla: `Enabled` frente a `Disabled`, y `Microsoft.Storage` frente a `Microsoft.Keyvault`.",
        },
        {
          desde: 58,
          hasta: 66,
          evidencia: "laboratorio/evidencia/EV-LAB-AZ-02.txt",
          titulo: "Prueba 2 · Cuenta privada, pero sin clave del cliente",
          texto:
            "Repite el intento corrigiendo solo una cosa: ahora el acceso público está deshabilitado. Sirve para comprobar que cada regla actúa por separado. Lo esperado es un rechazo que cite solo la regla de cifrado. La evidencia **EV-LAB-AZ-02** lo muestra: código de salida 1 y un único motivo, el mensaje SE:07 de la asignación `andespay-exigir-cmk`.",
          detalle: "El comando usa `--public-network-access Disabled` y no indica origen de clave, por lo que Azure asume `Microsoft.Storage`.",
        },
        {
          desde: 67,
          hasta: 81,
          evidencia: "laboratorio/evidencia/EV-LAB-AZ-03.txt",
          titulo: "Prueba 3 · La cuenta que sí cumple",
          texto:
            "Es la prueba positiva: una regla que rechaza todo no demuestra nada, hay que mostrar que lo correcto sí pasa. Crea una cuenta privada, con TLS 1.2 como mínimo, sin acceso público a los archivos y cifrada con la clave del almacén, usando la identidad administrada para llegar a esa clave. La evidencia **EV-LAB-AZ-03** registra código de salida 0 y los valores `Disabled`, `TLS1_2` y `Microsoft.Keyvault`. La última línea borra la cuenta para no dejar recursos ni costos.",
          detalle:
            "Esta prueba también valida el archivo `02_identidad_y_clave.tf`: la cuenta solo puede usar la clave porque la identidad tiene el rol «Key Vault Crypto Service Encryption User». La opción `--query` elige qué campos de la respuesta se guardan.",
        },
        {
          desde: 82,
          hasta: 90,
          evidencia: "laboratorio/evidencia/EV-LAB-AZ-04.txt",
          titulo: "Prueba 4 · Un solo rol, un solo recurso",
          texto:
            "Le pide a Azure la lista completa de permisos de la identidad administrada, en cualquier nivel. Lo esperado es una sola fila. La evidencia **EV-LAB-AZ-04** muestra exactamente eso: el rol «Key Vault Crypto Service Encryption User» y, como alcance, el almacén de claves `kv-andespay-rzb0d`. Es la demostración del privilegio mínimo.",
          detalle: "La opción `--all` hace que la búsqueda no se limite a un grupo de recursos: si la identidad tuviera otro rol en cualquier parte de la suscripción, aparecería.",
        },
        {
          desde: 91,
          hasta: 99,
          evidencia: "laboratorio/evidencia/EV-LAB-AZ-05.txt",
          titulo: "Prueba 5 · Los rechazos quedan registrados",
          texto:
            "Consulta el registro de actividad de Azure de las últimas dos horas y filtra los eventos de denegación por política. No basta con bloquear: tiene que quedar constancia de quién lo intentó y cuándo, porque eso es lo que después revisa una auditoría. La evidencia **EV-LAB-AZ-05** lista cuatro eventos, todos con estado `Failed`; dos corresponden a las cuentas de las pruebas 1 y 2.",
          detalle:
            "Ítem SE:10 (trazabilidad). El filtro busca la operación `Microsoft.Authorization/policies/deny/action`. Las horas del registro están en UTC: las 19:57 del archivo son las 16:57 de Chile, la hora de las pruebas 1 y 2. Los otros dos eventos son anteriores (19:37 y 19:49 UTC) y recaen sobre el grupo de recursos.",
        },
      ],
      preguntas: [
        {
          p: "¿El laboratorio prueba todo?",
          r: "No: solo las políticas de almacenamiento y la identidad administrada; el resto está validado en código (E5.7, Anexo C).",
        },
      ],
    },
    {
      ruta: "laboratorio/limpiar.sh",
      lenguaje: "bash",
      titulo: "limpiar.sh · Desarmar y comprobar",
      enUnaFrase: "Elimina todo lo que creó el laboratorio y comprueba que no quedó ningún recurso ni ninguna política.",
      comoEs: "desmontar la maqueta y revisar que la mesa quedó vacía.",
      comoEsOrigen: "nuevo",
      remedia: [],
      bloques: [
        {
          desde: 1,
          hasta: 6,
          titulo: "Qué elimina y qué queda por unos días",
          texto:
            "El programa borra todo lo del laboratorio. La cabecera avisa de una excepción: el almacén de claves queda «eliminado temporalmente» durante 7 días por la protección contra purga, que Azure exige para usar una clave del cliente. En ese estado no tiene costo.",
          detalle: "`set -euo pipefail` detiene el programa ante cualquier error; aquí sí conviene, a diferencia de `probar.sh`.",
        },
        {
          desde: 7,
          hasta: 13,
          titulo: "Destruir y verificar",
          texto:
            "Le pide a Terraform que destruya todo lo que creó, sin hacer preguntas. Después hace dos comprobaciones: lista los recursos que quedan en la suscripción y lista las asignaciones de políticas cuyo nombre empieza con `andespay`. Si las dos listas salen vacías, el laboratorio quedó limpio y las reglas ya no afectan a la suscripción.",
          detalle: "`terraform destroy -auto-approve` elimina sin pedir confirmación. La segunda comprobación importa: una política olvidada seguiría rechazando cuentas de almacenamiento en la suscripción del integrante.",
        },
      ],
      preguntas: [],
    },
  ],
};
