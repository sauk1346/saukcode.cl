export default {
  id: 'azure',
  titulo: 'Azure',
  resumen:
    'Describe en código la nube principal de AndesPay: ordena las suscripciones en una jerarquía, pone reglas que se heredan solas, crea identidades sin contraseña para los programas y guarda los registros donde nadie puede alterarlos. Responde a los problemas del caso: datos alcanzables desde internet, una cuenta compartida para desplegar, registros de solo 30 días y alertas sin responsable. Solo una parte se desplegó de verdad (las políticas de almacenamiento y una identidad administrada); el resto está validado como código.',
  comoEs:
    'ordenar el edificio principal de una empresa: un reglamento que rige en todos los pisos, una credencial propia para cada funcionario y un libro de novedades guardado en la caja fuerte de otra área',
  comoEsOrigen: 'nuevo',
  archivos: [
    {
      ruta: 'codigo/azure/00_base.tf',
      lenguaje: 'hcl',
      titulo: 'Base del módulo',
      enUnaFrase:
        'Prepara todo lo que los demás archivos necesitan: con qué herramienta se construye, en qué suscripción y con qué datos fijos (identificadores, región, correo de Seguridad).',
      comoEs:
        'la carátula de un plano: dice con qué herramientas se construye y anota las direcciones que usarán las demás hojas',
      comoEsOrigen: 'nuevo',
      remedia: [],
      bloques: [
        {
          desde: 1,
          hasta: 9,
          titulo: 'Encabezado: qué es y qué se probó',
          texto:
            'Es un comentario, no código que se ejecute. Presenta el módulo: la nube principal de AndesPay (Azure) escrita como código, pieza E5 del informe. También aclara, con honestidad, qué se probó de verdad y qué no.',
          detalle:
            'Todo el módulo pasó `terraform validate` (revisión de que el código está bien escrito). Solo se desplegaron en una suscripción de estudiante las políticas de `02_politicas.tf` y la identidad administrada de `03_identidades.tf` (evidencias EV-LAB-AZ-01 a 05). Lo demás no se desplegó (decisión D-13). Los identificadores son ficticios.',
        },
        {
          desde: 10,
          hasta: 24,
          titulo: 'Herramienta y conexión con Azure',
          texto:
            '[[Terraform]] es la herramienta que lee estos archivos y crea la infraestructura. Aquí se le indica qué versión usar y qué «proveedor» necesita: `azurerm`, el complemento que sabe hablar con Azure. El bloque `provider` dice en qué suscripción se trabaja por defecto: la de producción.',
          detalle:
            'Se pide Terraform 1.9 o superior y el proveedor `azurerm` de la serie 4. `resource_provider_registrations = "none"` evita que Terraform intente registrar servicios de Azure por su cuenta. El bloque `features {}` va vacío, pero el proveedor lo exige.',
        },
        {
          desde: 25,
          hasta: 40,
          titulo: 'Directorio y suscripciones',
          texto:
            'Una variable es un dato con nombre que se escribe una vez y se usa en muchos archivos. Aquí se guardan el identificador del directorio de [[Entra ID]] (`tenant_id`) y los de las cuatro suscripciones: producción, preproducción y laboratorio, que ya existen en el caso, y la de auditoría, que es nueva y la propone el diseño.',
          detalle:
            'La suscripción de auditoría es la propuesta de E3.1 del informe. Es la que luego usa `04_registros_y_alertas.tf` para guardar la evidencia separada de producción. Todos los identificadores son ficticios.',
        },
        {
          desde: 41,
          hasta: 58,
          titulo: 'Región, clúster y repositorio',
          texto:
            'Tres datos más: la región donde se crean los recursos, la dirección del emisor de identidades del clúster de producción (AKS, el Kubernetes administrado de Azure) y el nombre del repositorio de código desde el que despliegan los pipelines.',
          detalle:
            'Dos de estos valores son **supuestos declarados**, y conviene decirlo si preguntan. La región Chile Central es un supuesto porque el caso no informa regiones. El repositorio se modela con GitHub Actions bajo el supuesto de que el CI/CD (la cadena automática de integración y despliegue) admite OIDC (E4.3). OIDC es el estándar que permite a un sistema presentar un comprobante firmado en vez de una contraseña.',
        },
        {
          desde: 59,
          hasta: 69,
          titulo: 'Correo de Seguridad y cuentas de emergencia',
          texto:
            'Se anotan el correo que recibirá las alertas y los identificadores de las dos cuentas de emergencia. Ambos datos los usa el archivo de alertas: el correo es el destinatario y las dos cuentas son las que se vigilan.',
          detalle:
            'Las dos cuentas de emergencia se definen en el módulo de Entra ID (`entra/01_grupos.tf`); aquí solo se copian sus identificadores para poder escribir la alerta. Ver [[Cuenta de emergencia]].',
        },
        {
          desde: 70,
          hasta: 75,
          titulo: 'Grupo de recursos de seguridad',
          texto:
            'Un grupo de recursos es una carpeta de Azure donde se agrupan recursos relacionados. Este es el primer recurso real del módulo: una carpeta llamada `rg-andespay-seguridad`, en la región definida arriba.',
        },
      ],
      preguntas: [
        {
          p: '¿El laboratorio prueba todo?',
          r: 'No: solo las políticas de almacenamiento y la identidad administrada; el resto está validado en código (E5.7, Anexo C).',
        },
      ],
    },
    {
      ruta: 'codigo/azure/01_jerarquia.tf',
      lenguaje: 'hcl',
      titulo: 'Jerarquía de gobierno',
      enUnaFrase:
        'Ordena las suscripciones de AndesPay en un árbol de grupos de administración, para que una regla puesta arriba se aplique sola a todo lo que está debajo.',
      comoEs:
        'el organigrama de un edificio: lo que decide la administración central vale para todos los pisos',
      comoEsOrigen: 'nuevo',
      remedia: ['H6'],
      bloques: [
        {
          desde: 1,
          hasta: 11,
          titulo: 'Encabezado: el problema y el árbol',
          texto:
            'El caso dice que AndesPay tiene tres suscripciones «sin jerarquía de grupos de administración ni políticas heredadas». Es decir, cada suscripción se gobierna por separado y nada obliga a que todas cumplan lo mismo. El dibujo del comentario muestra la solución: una raíz llamada AndesPay y, debajo, tres ramas.',
          detalle:
            'Responde al requerimiento 4 del caso. Ítem SE:01 (línea base). Controles NIST SP 800-53 Rev. 5: CM-2 (configuración de línea base) y AC-5 (separación de funciones). La rama Auditoría es nueva y solo la administra Seguridad, lo que se relaciona con H6.',
        },
        {
          desde: 12,
          hasta: 16,
          titulo: 'La raíz: AndesPay',
          texto:
            'Crea el grupo de administración de más arriba. Un grupo de administración es un contenedor de suscripciones. Este es el punto donde `02_politicas.tf` cuelga las reglas, y por eso todo lo que esté debajo las hereda. Ver [[Políticas heredadas]].',
        },
        {
          desde: 17,
          hasta: 37,
          titulo: 'Las tres ramas',
          texto:
            'Crea tres grupos hijos de la raíz y mete cada suscripción en el suyo: **Producción** (los pagos reales), **No producción** (preproducción y laboratorio) y **Auditoría** (la suscripción nueva donde se guarda la evidencia).',
          detalle:
            '`parent_management_group_id` es lo que arma el árbol: apunta a la raíz. `subscription_ids` dice qué suscripciones van dentro. Separar Auditoría en su propia rama permite que quien opera producción no administre el lugar donde quedan sus propias huellas ([[Separación de funciones]], AC-5).',
        },
      ],
      preguntas: [],
    },
    {
      ruta: 'codigo/azure/02_politicas.tf',
      lenguaje: 'hcl',
      titulo: 'Políticas heredadas',
      enUnaFrase:
        'Define reglas que impiden crear servicios de datos abiertos a internet o sin clave de cifrado propia, y las asigna en la raíz para que rijan en todas las suscripciones.',
      comoEs: 'el reglamento del edificio: rige en todos los pisos, sin preguntar',
      comoEsOrigen: 'glosario',
      remedia: ['H5'],
      bloques: [
        {
          desde: 1,
          hasta: 17,
          titulo: 'Encabezado: qué remedia y qué se probó',
          texto:
            'El caso dice que la base de datos y el almacén de objetos aceptan tráfico desde internet. Eso deja los datos de tarjeta alcanzables (H5). Este archivo lo corrige con [[Azure Policy]]: reglas que Azure revisa cada vez que alguien crea o cambia un recurso. El comentario también explica qué parte se probó de verdad y cómo se desplegaría en AndesPay.',
          detalle:
            'Requerimiento 4. Ítems SE:06 (red), SE:07 (cifrado) y SE:01 (línea base). Controles NIST: SC-7 (protección de límites), SC-28 (información en reposo) y CM-7 (funcionalidad mínima). **Probado en Azure** el 28-11-2026: las dos reglas de almacenamiento rechazaron una cuenta pública y otra sin clave del cliente, y aceptaron una que cumplía ambas (EV-LAB-AZ-01 a 03). Las reglas de Azure SQL y Service Bus siguen el mismo patrón, pero **no se probaron**. Despliegue en dos etapas: primero «audit» (solo avisa) para medir lo que hoy no cumple y luego «deny» (rechaza), según E3.1. La única excepción es el borde público de pagos ([[Front Door]]), que no es un servicio de datos.',
        },
        {
          desde: 18,
          hasta: 26,
          titulo: 'Lista de servicios de datos a proteger',
          texto:
            'Una tabla pequeña con los tres servicios de datos que se quieren cerrar: almacenamiento, base de datos SQL y Service Bus (la mensajería). Para cada uno anota su tipo y el nombre de la propiedad que dice si acepta acceso público. Así la regla se escribe una sola vez y se repite para los tres.',
          detalle:
            '`locals` define valores internos del archivo. El «alias» es el nombre con que Azure Policy lee una propiedad de un recurso; aquí, `publicNetworkAccess` de cada servicio.',
        },
        {
          desde: 27,
          hasta: 48,
          titulo: 'Regla 1: sin acceso público',
          texto:
            'Crea una regla por cada servicio de la tabla anterior. La regla dice: «si el recurso es de este tipo y su acceso público no está desactivado, aplica el efecto». El efecto no queda fijo: es un parámetro que puede ser avisar (`Audit`), rechazar (`Deny`) o no hacer nada (`Disabled`).',
          detalle:
            '`for_each` repite el recurso una vez por cada servicio. La condición usa `notEquals = "Disabled"` a propósito: si la propiedad falta, Azure la trata como habilitada, y con «distinto de desactivado» se atrapan los dos casos (habilitada o ausente). El valor por defecto del efecto es `Audit`. Las definiciones se guardan en el grupo raíz para poder asignarlas ahí.',
        },
        {
          desde: 49,
          hasta: 68,
          titulo: 'Regla 2: clave del cliente en almacenamiento',
          texto:
            'Segunda regla, solo para cuentas de almacenamiento: exige que el cifrado use una clave que controla AndesPay y no una del proveedor. Si la clave no viene de Key Vault (el servicio de Azure que guarda claves), se aplica el efecto. Ver [[Clave del cliente (CMK)]].',
          detalle:
            'La condición revisa `encryption.keySource`: debe ser `Microsoft.Keyvault`. Corresponde a SE:07 y al control SC-28. Es una de las dos reglas probadas en el laboratorio: Azure rechazó una cuenta privada sin clave del cliente citando solo esta regla (EV-LAB-AZ-02).',
        },
        {
          desde: 69,
          hasta: 94,
          titulo: 'Iniciativa: las reglas en un solo paquete',
          texto:
            'Una iniciativa es un paquete de reglas. Aquí se juntan las tres de «sin acceso público» y la de clave del cliente bajo un nombre: «Línea base de protección de datos». Así se asignan y se revisan como una sola cosa, en vez de cuatro reglas sueltas.',
          detalle:
            'El bloque `dynamic` recorre las tres reglas de acceso público y las agrega sin repetir código; la de clave del cliente se agrega aparte. El paquete tiene un único parámetro `efecto` que se traspasa a todas las reglas, de modo que el paso de «audit» a «deny» se hace cambiando un solo valor.',
        },
        {
          desde: 95,
          hasta: 107,
          titulo: 'Asignación en la raíz',
          texto:
            'Definir una regla no basta: hay que asignarla a un lugar. Aquí el paquete se asigna al grupo raíz AndesPay, y por eso lo heredan los tres grupos y todas sus suscripciones. El efecto queda en `Deny`: Azure rechaza el recurso que no cumple y muestra un mensaje que explica por qué.',
          detalle:
            'El comentario «tras la etapa Audit» recuerda que `Deny` es el estado final: primero se mide en modo aviso (E3.1). El mensaje de incumplimiento cita los ítems SE:06 y SE:07. Este es el punto que hace real la frase «políticas heredadas» del requerimiento 4.',
        },
      ],
      preguntas: [
        {
          p: '¿Qué ítem SE respalda eliminar los puntos públicos y qué pilar se perjudica, y en cuánto?',
          r: 'SE:06 (red y segmentación). Se perjudica Optimización de costos: unos USD 220 al mes a precios de lista. También Confiabilidad: un componente más antes del cierre de las 06:00, mitigado con dos túneles (E2, E3.4).',
        },
        {
          p: '¿El laboratorio prueba todo?',
          r: 'No: solo las políticas de almacenamiento y la identidad administrada; el resto está validado en código (E5.7, Anexo C).',
        },
      ],
    },
    {
      ruta: 'codigo/azure/03_identidades.tf',
      lenguaje: 'hcl',
      titulo: 'Identidades de carga',
      enUnaFrase:
        'Le da a cada programa y a cada pipeline su propia identidad sin contraseña, para reemplazar la clave guardada entre nubes y la cuenta compartida svc_deploy.',
      comoEs: 'la credencial de un funcionario: se la da la empresa, no la inventa él',
      comoEsOrigen: 'glosario',
      remedia: ['H1', 'H4'],
      bloques: [
        {
          desde: 1,
          hasta: 12,
          titulo: 'Encabezado: qué remedia',
          texto:
            'Una «identidad de carga» es la identidad de un programa, no de una persona. El archivo ataca dos hallazgos: H1, la clave entre nubes que está en la configuración y en tres pipelines, y H4, la cuenta [[svc_deploy]], que es compartida, se usa de forma interactiva y no deja saber quién hizo qué. La solución es que nadie guarde contraseñas ni claves.',
          detalle:
            'Requerimiento 1. Ítems SE:05 (identidad), SE:09 (secretos) y SE:02 (desarrollo seguro). Controles NIST: IA-2 (identificación única), IA-9 (servicios), AC-6 (mínimo privilegio) y AU-10 (no repudio: cada despliegue tiene su identidad). El caso pide como entregable la definición de la identidad administrada del lado primario, en código. La identidad del trabajador de conciliación se desplegó en el laboratorio con un solo rol sobre un solo recurso (EV-LAB-AZ-04).',
        },
        {
          desde: 13,
          hasta: 26,
          titulo: 'Identidad del trabajador de conciliación',
          texto:
            'Crea una carpeta (grupo de recursos) y, dentro, la [[Identidad administrada]] del [[Trabajador de conciliación]], el programa de Azure que intercambia archivos con AWS. Azure le entrega la identidad al programa; no hay contraseña que guardar ni que se pueda filtrar.',
          detalle:
            'Es la **única** identidad que puede pedir un token para la audiencia de AWS, porque la aplicación de Entra ID exige asignación de rol (`entra/04_aplicacion_aws.tf`). Su identificador es el «sub» ([[Sujeto]]) que exige la política de confianza en AWS: AWS acepta a esta identidad exacta y a ninguna otra. Es el lado Azure de la [[Federación]] que reemplaza a la clave de H1.',
        },
        {
          desde: 27,
          hasta: 42,
          titulo: 'Identidad de la API de autorización',
          texto:
            'Crea otra identidad para la API de autorización, que corre en el clúster de Kubernetes (AKS). La «credencial federada» es la regla que dice quién puede usar esa identidad: solo una cuenta de servicio concreta del clúster. Otro programa del mismo clúster no puede usarla.',
          detalle:
            'La credencial federada compara tres datos del comprobante que presenta el programa: el emisor (`issuer`, el clúster de producción), la audiencia (`api://AzureADTokenExchange`) y el sujeto (`system:serviceaccount:pagos:api-autorizacion`, es decir, la cuenta de servicio `api-autorizacion` del espacio `pagos`). Si alguno no coincide, no hay identidad.',
        },
        {
          desde: 43,
          hasta: 65,
          titulo: 'Una identidad por pipeline y por ambiente',
          texto:
            'En vez de una cuenta compartida, cada ambiente (producción, preproducción y laboratorio) tiene su propia identidad de [[Pipeline]]. La credencial federada solo acepta comprobantes que vengan del repositorio de AndesPay y del ambiente indicado. En producción, además, el ambiente exige que otra persona apruebe antes de desplegar.',
          detalle:
            '`for_each` crea las tres identidades y sus tres credenciales con el mismo código. El emisor es el de GitHub Actions y el sujeto tiene la forma `repo:andespay/plataforma-pagos:environment:produccion`. Como no hay clave guardada en el pipeline, filtrar el repositorio no entrega credenciales. Y como cada ambiente tiene su identidad, cada despliegue queda atribuido (AU-10).',
        },
        {
          desde: 66,
          hasta: 78,
          titulo: 'Permiso mínimo para el pipeline de producción',
          texto:
            'Le da a la identidad del pipeline de producción un solo permiso: desplegar en el clúster de producción. No es propietaria de nada. Es lo contrario de svc_deploy, que tenía el rol más alto sobre la suscripción.',
          detalle:
            'El rol es `Azure Kubernetes Service RBAC Writer` y el alcance (`scope`) es únicamente el clúster. Aplica AC-6 (mínimo privilegio). **Supuesto declarado**: que el clúster usa RBAC de Azure para Kubernetes (RBAC es el control de acceso basado en roles).',
        },
        {
          desde: 79,
          hasta: 83,
          titulo: 'Salida: el dato que necesita AWS',
          texto:
            'Un `output` es un valor que Terraform muestra al terminar. Aquí entrega el identificador de la identidad del trabajador de conciliación, porque el módulo de AWS lo necesita para escribir su política de confianza.',
          detalle:
            'Ese valor va en `aws/federacion.auto.tfvars.json` con el nombre `sujeto_conciliacion`. Es el puente entre los dos módulos: lo que Azure crea aquí es lo que AWS exige allá.',
        },
      ],
      preguntas: [
        {
          p: 'Si mañana se filtra el repositorio de pipelines, ¿qué puede hacer el atacante y qué no?',
          r: 'No encuentra claves: los pipelines usan credenciales federadas por ambiente y la clave IAM se elimina. No puede pedir un token para la audiencia de AWS, porque Entra ID solo lo emite a la identidad administrada del trabajador. Si fabrica un token con su propia clave, STS lo rechaza por la firma (caso C6). Lo que sí puede: proponer un cambio malicioso al código, que queda detenido por la aprobación obligatoria del ambiente de producción (E5.7).',
        },
        {
          p: '¿El laboratorio prueba todo?',
          r: 'No: solo las políticas de almacenamiento y la identidad administrada; el resto está validado en código (E5.7, Anexo C).',
        },
      ],
    },
    {
      ruta: 'codigo/azure/04_registros_y_alertas.tf',
      lenguaje: 'hcl',
      titulo: 'Registros y alertas',
      enUnaFrase:
        'Junta los registros en un lugar que solo administra Seguridad, los conserva 400 días con una copia que nadie puede borrar y hace que cada alerta tenga un responsable.',
      comoEs: 'una caja fuerte de otra área: Operaciones deposita, pero no tiene la llave',
      comoEsOrigen: 'glosario',
      remedia: ['H6', 'H7'],
      bloques: [
        {
          desde: 1,
          hasta: 12,
          titulo: 'Encabezado: qué remedia',
          texto:
            'Dos hallazgos. H6: los registros duran 30 días, no hay registros de acceso a datos y nada los protege. H7: hay 1.240 alertas sin responsable. El archivo responde con un plan: dónde se guardan los [[Registros (logs)]], por cuánto tiempo, quién los administra y quién recibe las alertas.',
          detalle:
            'Requerimientos 2 y 6. Ítems SE:10 (monitoreo) y SE:12 (respuesta a incidentes). Controles NIST SP 800-53: AU-2 (eventos registrables), AU-6 (revisión), [[AU-9]] (protección de la información de auditoría), AU-11 (retención), SI-4 (monitoreo del sistema) e IR-4 (manejo de incidentes). También cita SP 800-92 (ciclo de vida del registro) y SP 800-137 (monitoreo continuo). [[Retención]] según E3.5: 90 días consultables y 400 en total, con copia inmutable en la suscripción de auditoría, que solo administra Seguridad.',
        },
        {
          desde: 13,
          hasta: 25,
          titulo: 'Segunda conexión: la suscripción de auditoría',
          texto:
            'Abre una segunda conexión con Azure, esta vez hacia la suscripción de auditoría, y crea ahí una carpeta (grupo de recursos). Los recursos que digan `provider = azurerm.auditoria` se crean en esa suscripción y no en producción.',
          detalle:
            '`alias = "auditoria"` es el nombre de esta segunda conexión. Separar la evidencia en otra suscripción es la base de la protección: quien opera producción no administra el lugar donde quedan sus huellas (AU-9).',
        },
        {
          desde: 26,
          hasta: 47,
          titulo: 'Espacio de trabajo y retención de 400 días',
          texto:
            'Crea el espacio de trabajo de Log Analytics, el servicio de Azure donde se juntan y se consultan los registros. Guarda 90 días listos para consultar (antes eran 30). Además, para las cuatro tablas que sostienen el informe al banco, fija 400 días en total: 90 consultables y el resto en archivo.',
          detalle:
            'Las tablas son `SigninLogs` (inicios de sesión), `AuditLogs` (cambios en el directorio), `AzureActivity` (quién hizo qué en Azure) y `AzureDiagnostics` (registros de los recursos). Control AU-11. Según el informe (E6.2), ninguna norma revisada fija un plazo: los 400 días son una **decisión de diseño** que cubre los 12 meses del banco con un margen operativo.',
        },
        {
          desde: 48,
          hasta: 58,
          titulo: 'Entra ID envía sus registros',
          texto:
            'Conecta [[Entra ID]] con el espacio de trabajo. Desde ese momento llegan ahí los inicios de sesión y la auditoría del directorio: los de personas, los de programas y los de identidades administradas.',
          detalle:
            'Se activan cinco categorías: `SignInLogs`, `AuditLogs`, `NonInteractiveUserSignInLogs`, `ServicePrincipalSignInLogs` y `ManagedIdentitySignInLogs`. Esto exige licencia Entra ID P1 o P2. Sin estos registros no funcionaría la alerta de cuentas de emergencia de más abajo.',
        },
        {
          desde: 59,
          hasta: 70,
          titulo: 'Copia inmutable: su identidad',
          texto:
            'Empieza la parte de la copia que no se puede borrar. El comentario explica el diseño: una cuenta de almacenamiento en la suscripción de auditoría, sin acceso público y con retención bloqueada de 400 días. El primer recurso es una identidad administrada para esa cuenta; la usará para leer su clave de cifrado.',
          detalle:
            'Dato útil para la defensa: la primera versión de este archivo no tenía clave del cliente y Checkov (la herramienta que revisa el código en busca de fallas de seguridad) lo detectó con la regla CKV2_AZURE_1. Se corrigió para que el archivo cumpla la misma línea base que exige `02_politicas.tf`.',
        },
        {
          desde: 71,
          hasta: 100,
          titulo: 'Almacén de claves y clave del cliente',
          texto:
            'Crea un Key Vault (almacén de claves de Azure) en la suscripción de auditoría y, dentro, la clave con que se cifra el archivo. Luego le da a la identidad del paso anterior un solo permiso: usar esa clave para cifrar. Así AndesPay controla la clave, no el proveedor. Ver [[Clave del cliente (CMK)]].',
          detalle:
            'El almacén tiene protección contra purga (`purge_protection_enabled`) y 90 días de borrado recuperable, para que la clave no se pueda eliminar de forma definitiva por error o mala intención. La clave es de tipo `RSA-HSM` de 3072 bits y solo sirve para envolver y desenvolver otras claves (`wrapKey`, `unwrapKey`). El rol asignado es `Key Vault Crypto Service Encryption User`. Las líneas `#checkov:skip` son excepciones justificadas: explican por qué una regla de Checkov no aplica (el acceso se restringe con RBAC y punto de enlace privado; la clave se rota con una política de rotación anual en vez de una fecha de vencimiento).',
        },
        {
          desde: 101,
          hasta: 120,
          titulo: 'Cuenta de almacenamiento del archivo: cerrada',
          texto:
            'Primero anota la subred privada de la red de auditoría. Después crea la cuenta de almacenamiento donde quedará la copia. Está cerrada por todos lados: sin acceso desde internet, sin contenidos públicos y sin claves de acceso compartidas.',
          detalle:
            '`public_network_access_enabled = false` cumple la regla de «sin acceso público» de `02_politicas.tf`. `shared_access_key_enabled = false` obliga a entrar con una identidad y no con una clave fija. `min_tls_version = "TLS1_2"` exige conexiones cifradas. `GZRS` es el tipo de replicación: guarda copias en varias zonas y en otra región. Las dos líneas `#checkov:skip` justifican excepciones: la cuenta no usa colas y las lecturas se registran más abajo.',
        },
        {
          desde: 121,
          hasta: 138,
          titulo: 'Cuenta de almacenamiento: cifrado y recuperación',
          texto:
            'Termina la cuenta de almacenamiento. Le asigna la identidad creada antes, le indica que cifre con la clave del cliente y activa 30 días de recuperación para lo que se borre.',
          detalle:
            '`customer_managed_key` cumple la regla de clave del cliente (SE:07). `depends_on` obliga a Terraform a dar primero el permiso sobre la clave y crear después la cuenta; en otro orden, la cuenta no podría leer su clave.',
        },
        {
          desde: 139,
          hasta: 152,
          titulo: 'Entrada privada al archivo',
          texto:
            'Como la cuenta no acepta internet, necesita una entrada por dentro. El [[Punto de enlace privado]] conecta la cuenta con la subred de la red de auditoría, de modo que solo se llega a ella por la red privada.',
          detalle:
            'El punto de enlace apunta al subservicio `blob`, que es donde se guardan los archivos. Corresponde a SE:06 (red).',
        },
        {
          desde: 153,
          hasta: 162,
          titulo: 'Quién lee la evidencia también queda registrado',
          texto:
            'Activa el registro de todo lo que pasa con el archivo: lecturas, escrituras y borrados. Esos registros van al espacio de trabajo. Así no solo se guarda la evidencia: también se sabe quién la consultó.',
          detalle:
            'Categorías `StorageRead`, `StorageWrite` y `StorageDelete`. Es la configuración que citan las excepciones de Checkov de la cuenta y del contenedor.',
        },
        {
          desde: 163,
          hasta: 174,
          titulo: 'Contenedor con retención bloqueada',
          texto:
            'Crea el contenedor `evidencia` (la carpeta dentro de la cuenta) y le pone una política de inmutabilidad de 400 días, bloqueada. Durante ese plazo los archivos no se pueden modificar ni borrar. Ver [[Archivo inmutable]].',
          detalle:
            '`locked = true` es lo que impide acortar el plazo: según el comentario del archivo, nadie puede hacerlo. Es el control AU-9 llevado a la práctica y el «archivo WORM» que el informe asocia a H6 (WORM: se escribe una vez y se lee muchas).',
        },
        {
          desde: 175,
          hasta: 183,
          titulo: 'Exportación continua al archivo',
          texto:
            'Conecta las dos piezas: una regla que copia las cuatro tablas de evidencia desde el espacio de trabajo hacia la cuenta de almacenamiento inmutable. Así existe una copia consultable y otra que nadie puede alterar.',
          detalle: 'Usa la misma lista `tablas_evidencia` definida arriba, para que lo que se retiene 400 días y lo que se copia sea exactamente lo mismo.',
        },
        {
          desde: 184,
          hasta: 195,
          titulo: 'Grupo de acción: el responsable de las alertas',
          texto:
            'Un grupo de acción es la lista de a quién avisar cuando salta una alerta. Aquí hay uno: el turno de Seguridad, por correo. Es la respuesta directa a H7: toda alerta tiene un responsable.',
          detalle:
            'El correo viene de la variable `correo_seguridad` de `00_base.tf`. Las dos alertas de abajo apuntan a este grupo.',
        },
        {
          desde: 196,
          hasta: 222,
          titulo: 'Alerta: uso de una cuenta de emergencia',
          texto:
            'Cada 5 minutos revisa los inicios de sesión. Si aparece aunque sea uno de las dos cuentas de emergencia, dispara una alerta crítica al grupo de Seguridad. Una [[Cuenta de emergencia]] no se usa a diario; si alguien entra con ella, hay que saberlo de inmediato.',
          detalle:
            'La consulta está escrita en KQL, el lenguaje de consultas de Log Analytics: busca en `SigninLogs` los inicios cuyo usuario sea una de las dos cuentas. `threshold = 0` con `GreaterThan` significa «más de 0», o sea, basta un inicio. `severity = 0` es la severidad más alta. `PT5M` son 5 minutos. La descripción fija la revisión obligatoria por Seguridad en 24 horas (D-11). Responde al requerimiento 2 y a la pregunta 4 del caso. Ojo: esta alerta no se desplegó en un Entra ID real; se probó sobre datos sintéticos.',
        },
        {
          desde: 223,
          hasta: 239,
          titulo: 'Alerta: cambios de permisos en producción',
          texto:
            'Segunda alerta: cada vez que alguien asigna un rol nuevo en la suscripción de producción, avisa a Seguridad. Sirve para que nadie reciba permisos sin que alguien lo vea.',
          detalle:
            'Es una alerta del registro de actividad, que no requiere licencia adicional. Vigila la operación `Microsoft.Authorization/roleAssignments/write` (crear una asignación de rol) dentro de la suscripción de producción.',
        },
      ],
      preguntas: [
        {
          p: 'El administrador de emergencia se usó una vez. ¿Cómo se detectó, en cuánto y quién lo revisó?',
          r: 'Regla de alerta sobre los inicios de sesión de las dos cuentas (umbral: más de 0). En los datos de prueba: alerta a los 3,4 minutos y revisión por Seguridad (EMP-027) a las 7,1 horas, clasificada como emergencia real. Meta: 15 minutos y 24 horas. Control AC-2(12). Es una prueba sobre datos sintéticos; en Entra ID real no se desplegó (E5.5, P-09).',
        },
        {
          p: '¿Qué controles AC, IA y AU sustentan la auditoría y cómo demuestra que el registro no se alteró?',
          r: 'AC-2 y AC-6(7), IA-2(1) e IA-5, AU-6, AU-9 y AU-9(3), y AU-11 (retención). Integridad: huella SHA-256 por hora sellada en almacenamiento inmutable; en AWS, `aws cloudtrail validate-logs` y Object Lock en modo cumplimiento. La prueba P-07 encontró 1 hora alterada de 1.828 (E6.3, E6.5).',
        },
        {
          p: '¿Por qué no un SIEM?',
          r: 'Costo y complejidad inicial; Log Analytics cubre consulta y alertas (tabla de servicios, E3.3).',
        },
      ],
    },
  ],
};
