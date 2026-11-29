export default {
  id: 'antes',
  titulo: 'Estado actual (el «antes»)',
  resumen:
    'Este módulo no arregla nada: describe en código cómo está AndesPay hoy, con sus problemas. Sirve para que un analizador independiente (Checkov) revise ese estado y lo compare con el diseño propuesto. El resultado es la cifra que se cita en la defensa: el estado actual falla 40 controles y el diseño, ninguno.',
  comoEs:
    'la foto del «antes» en una remodelación: no se construye nada con ella, solo sirve para compararla con la foto del «después»',
  comoEsOrigen: 'nuevo',
  archivos: [
    {
      ruta: 'codigo/antes/estado_actual.tf',
      lenguaje: 'hcl',
      titulo: 'El estado actual de AndesPay, escrito como código',
      enUnaFrase:
        'Reproduce los problemas del caso (clave fija, datos abiertos a internet, registros pobres y propietario permanente) para que Checkov los detecte y se puedan comparar con el diseño.',
      comoEs:
        'el croquis de una casa con sus fallas dibujadas a propósito, para que un inspector externo las marque una por una',
      comoEsOrigen: 'nuevo',
      remedia: [],
      bloques: [
        {
          desde: 1,
          hasta: 7,
          titulo: 'Encabezado: esto no es el diseño',
          texto:
            'El comentario inicial avisa lo más importante: este archivo **no es la solución** y **no se despliega** (no se crea nada real con él). Solo reproduce los hechos del caso. Cada recurso que viene después cita la frase del enunciado o el hallazgo que representa. Los identificadores son ficticios.',
          detalle:
            'El objetivo es que un escáner independiente, Checkov, encuentre los problemas por su cuenta. Así la comparación con el diseño (módulos `aws` y `azure`) no depende solo de la opinión del grupo. En el informe está en E5.7, Tabla 16.',
        },
        {
          desde: 8,
          hasta: 21,
          titulo: 'Con qué nubes habla el archivo',
          texto:
            '[[Terraform]] necesita saber con qué nubes va a trabajar. Aquí se declaran dos «proveedores» (los conectores de Terraform con cada nube): `aws` para Amazon y `azurerm` para Azure. La región `sa-east-1` y el identificador de la suscripción son datos de ejemplo.',
          detalle:
            'El estado actual usa las dos nubes en un solo archivo porque el caso tiene problemas en ambas. `resource_provider_registrations = "none"` evita que Terraform intente registrar servicios en una suscripción que no existe: el archivo solo se analiza, no se ejecuta contra Azure.',
        },
        {
          desde: 22,
          hasta: 40,
          titulo: 'H1 · Usuario de AWS con clave fija y permiso total',
          texto:
            'Son tres recursos que juntos forman el hallazgo **H1**. Primero, un usuario de AWS llamado `integracion-azure`. Segundo, su [[Clave IAM]]: una clave de larga duración que no vence sola. Tercero, su permiso: `s3:*` sobre `*`, es decir, **cualquier acción** de almacenamiento sobre **cualquier recurso**. Si alguien copia esa clave, puede leer, cambiar o borrar los archivos de conciliación hasta que alguien la cambie.',
          detalle:
            'Según el caso, la clave se creó en 2023 y lleva 34 meses sin rotación; está replicada en tres pipelines. Es una [[Credencial estática]]. El diseño la reemplaza por [[Federación]] con credenciales temporales (módulo `aws` y `entra/04_aplicacion_aws.tf`). En el plan de remediación es F-01, severidad crítica, plazo de 7 días.',
        },
        {
          desde: 41,
          hasta: 46,
          titulo: 'El bucket de conciliación, sin protección',
          texto:
            'Se crea el [[Bucket]] `andespay-conciliacion` con una sola línea: su nombre. Lo que está mal es **todo lo que falta**. No tiene bloqueo de acceso público, ni cifrado con clave propia, ni versionado (guardar versiones anteriores de cada archivo), ni registro de accesos. Representa la frase del caso: «El almacén de objetos acepta tráfico desde internet».',
          detalle:
            'En Terraform, lo que no se escribe queda con el valor por defecto. Por eso un recurso tan corto acumula varios controles fallidos en Checkov: por ejemplo, `CKV_AWS_145` (cifrado con clave propia) y `CKV_AWS_18` (registro de accesos).',
        },
        {
          desde: 47,
          hasta: 52,
          titulo: 'H6 · CloudTrail al mínimo',
          texto:
            '[[CloudTrail]] es el servicio de AWS que anota quién hizo qué en la cuenta. Aquí existe, pero al mínimo: no registra los eventos de datos (quién leyó o escribió cada archivo) y no tiene validación de integridad (la comprobación de que nadie alteró los registros). Además, guarda sus registros en el mismo bucket desprotegido del bloque anterior. Es parte del hallazgo **H6**.',
          detalle:
            'Checkov lo marca, entre otros, con `CKV_AWS_36` (validación de archivos de registro) y `CKV_AWS_35` (cifrado de los registros). En el diseño, los registros van a una cuenta de auditoría separada, con Object Lock, y se comprueban con `aws cloudtrail validate-logs`.',
        },
        {
          desde: 53,
          hasta: 78,
          titulo: 'La base de datos, abierta a internet',
          texto:
            'Aquí hay tres piezas. El servidor de base de datos `sql-andespay-prod`, donde están las transacciones, tiene `public_network_access_enabled = true`: **se puede llegar a él desde internet**. La única barrera es la regla de firewall `oficina`, que deja pasar un rango de direcciones (de `200.0.0.0` a `200.0.255.255`). La variable `clave_sql` es la contraseña del administrador, con un valor de ejemplo que no es una clave real.',
          detalle:
            'El enunciado dice que la base «acepta tráfico desde internet con reglas de firewall por rango de IP» y que tiene «registros de acceso a datos no habilitados»: en el código no hay ningún recurso de auditoría para el servidor. Filtrar por [[Dirección IP]] fue la alternativa descartada; el diseño usa red privada. Checkov lo marca con `CKV_AZURE_113` (acceso público) y `CKV_AZURE_23` (auditoría). Lo único correcto aquí es `minimum_tls_version = "1.2"`.',
        },
        {
          desde: 79,
          hasta: 88,
          titulo: 'Cuenta de almacenamiento pública',
          texto:
            'Es una cuenta de almacenamiento de Azure (un lugar para guardar archivos) con el mismo problema que la base de datos: `public_network_access_enabled = true`, o sea, acceso desde internet. Tampoco usa una clave de cifrado controlada por AndesPay.',
          detalle:
            'La [[Clave del cliente (CMK)]] es la clave de cifrado que controla la empresa y no el proveedor. En el laboratorio de Azure se comprobó que, con las políticas del diseño, la plataforma rechaza una cuenta de almacenamiento pública o sin clave del cliente.',
        },
        {
          desde: 89,
          hasta: 97,
          titulo: 'H6 · Registros que duran solo 30 días',
          texto:
            'El espacio de trabajo de Log Analytics es el lugar donde Azure junta los [[Registros (logs)]]. Hay uno solo y `retention_in_days = 30` hace que cada registro se borre al mes. El banco pide auditar los accesos de los últimos doce meses: con 30 días de memoria, esa evidencia ya no existe. Es la otra mitad del hallazgo **H6**.',
          detalle:
            'El diseño sube la [[Retención]] a 90 días consultables y 400 en total, con un archivo que no se puede modificar. En el plan de remediación, H6 es F-06 («Registro insuficiente y alterable»), severidad alta, plazo de 30 días.',
        },
        {
          desde: 98,
          hasta: 108,
          titulo: 'El almacén de secretos, casi sin usar',
          texto:
            'Key Vault es el servicio de Azure hecho para guardar secretos (contraseñas y claves). En AndesPay existe, pero casi vacío: según el caso, los secretos están «en variables de entorno del pipeline». Además, `purge_protection_enabled = false` deja el almacén sin protección contra purga: lo que se borra se puede eliminar de forma definitiva.',
          detalle:
            'Un [[Pipeline]] es la cadena automática que instala el código; guardar secretos en sus variables significa que quien accede al pipeline puede verlos. Checkov marca este recurso con `CKV_AZURE_110` (protección contra purga) y `CKV_AZURE_42` (almacén recuperable).',
        },
        {
          desde: 109,
          hasta: 114,
          titulo: 'H2 y H4 · svc_deploy, propietario para siempre',
          texto:
            'Este recurso le da el rol `Owner` sobre **toda la suscripción** de producción a la cuenta compartida [[svc_deploy]]. Junta dos hallazgos. **H2**: el permiso es permanente, sin aprobación, vigencia ni revisión. **H4**: la cuenta es compartida, así que no se puede saber qué persona hizo cada cambio.',
          detalle:
            '[[Propietario (Owner)]] es el rol más alto de Azure: puede hacer todo, incluso dar permisos a otros. El caso habla de 14 propietarios permanentes; el archivo representa uno, `svc_deploy`. La decisión del informe (E5.2) es eliminarlo en 30 días, después de migrar los tres pipelines a identidades federadas por ambiente. Los hallazgos H3, H5 y H7 no aparecen en este archivo.',
        },
      ],
      preguntas: [
        {
          p: '¿Qué haría primero?',
          r: 'Eliminar la clave IAM (7 días) y la copia sin enmascarar (48 horas) (E7.5).',
        },
      ],
    },
  ],
};
