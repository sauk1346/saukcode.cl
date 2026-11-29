export default {
  id: 'entra',
  titulo: 'Identidad en Azure (Entra ID)',
  resumen:
    'Este módulo define quién puede entrar a AndesPay, qué prueba de identidad se le pide y por cuánto tiempo tiene un permiso alto. Resuelve tres problemas del caso: los 14 propietarios permanentes (H2), la MFA parcial con la excepción de proveedores (H3) y, del lado de Azure, la clave fija hacia AWS (H1). Está validado, pero no desplegado: exige administrar un directorio con licencia Entra ID P2. Entra ID es el servicio de identidad de Microsoft Azure (antes Azure Active Directory).',
  comoEs: 'la portería del edificio: tiene la lista de quién puede pasar',
  comoEsOrigen: 'glosario',
  archivos: [
    {
      ruta: 'codigo/entra/00_base.tf',
      lenguaje: 'hcl',
      titulo: 'Base del módulo: conexión y datos compartidos',
      enUnaFrase:
        'Conecta Terraform con el directorio de Entra ID y anota los datos que usan los otros cuatro archivos, como las dos cuentas de emergencia.',
      comoEs:
        'la primera hoja de un plano: dice con qué herramientas se trabaja y anota los datos que las demás hojas necesitan',
      comoEsOrigen: 'nuevo',
      remedia: [],
      bloques: [
        {
          desde: 1,
          hasta: 9,
          titulo: 'Encabezado: qué es este módulo y hasta dónde se probó',
          texto:
            'El comentario presenta el módulo: es la identidad de las **personas** en [[Entra ID]], la pieza E5 del informe. Entra ID decide quién entra, con qué prueba de identidad y con qué privilegio temporal. También declara el límite de la evidencia: el código pasó la revisión `terraform validate`, pero **no se desplegó**.',
          detalle:
            'Entra ID es el [[PDP]] (punto de decisión de política) para las personas. No se desplegó porque [[PIM]] y el acceso condicional por riesgo exigen administrar un directorio con [[Entra ID P2]], y la cuenta de estudiante no lo permite (decisión D-13). Los identificadores son ficticios.',
        },
        {
          desde: 10,
          hasta: 23,
          titulo: 'Con qué herramienta y contra qué directorio',
          texto:
            'Este bloque le dice a [[Terraform]] qué necesita para trabajar: una versión mínima del propio Terraform y el proveedor `azuread`, que es el conector para hablar con Entra ID. Luego indica el directorio de AndesPay con `tenant_id`.',
          detalle:
            'El [[Directorio (inquilino)]] es el espacio propio de la organización dentro de Entra ID. `~> 3.0` significa «cualquier versión 3.x»: así el código no se rompe si mañana sale una versión 4 con cambios. El identificador del directorio es de ejemplo.',
        },
        {
          desde: 24,
          hasta: 33,
          titulo: 'Las dos cuentas de emergencia',
          texto:
            'Una variable es un dato con nombre que otros archivos reutilizan. Esta guarda los identificadores de las **dos** cuentas de emergencia. Las cuentas no se crean con código: se crean a mano, porque la llave física de cada una se registra en persona. Aquí solo se anotan sus identificadores para poder nombrarlas en las reglas.',
          detalle:
            'Una [[Cuenta de emergencia]] sirve para recuperar el acceso si falla lo normal. Según el comentario (decisión D-11), son cuentas solo en la nube, sin licencia ni buzón, con passkey [[FIDO2]] distinta de la de los administradores. El informe agrega (E5.5) que las llaves se guardan en dos cajas fuertes de ubicaciones separadas.',
        },
        {
          desde: 34,
          hasta: 43,
          titulo: 'La identidad del trabajador y el «factor fuerte»',
          texto:
            'Hay dos datos más. La variable `identidad_conciliacion_principal_id` es el identificador del programa que hace la conciliación; se usa en el archivo 04 para darle permiso de pedir el token hacia AWS. El valor local `mfa_resistente_phishing` es un atajo: guarda el identificador de la exigencia «MFA resistente al phishing» para no repetirlo en cada regla del archivo 02.',
          detalle:
            'El [[Trabajador de conciliación]] usa una [[Identidad administrada]] que se crea en otro módulo (`azure/03_identidades.tf`). El identificador terminado en `...0004` es una fortaleza de autenticación integrada de Entra ID, con valor fijo definido por Microsoft: no lo inventó el grupo.',
        },
      ],
      preguntas: [
        {
          p: '¿Dónde están el PDP y el PEP?',
          r: 'PDP: Entra ID (personas) y STS (cargas hacia AWS). PEP: Front Door/WAF, APIM, RBAC, la política del bucket y los roles IAM (E3.5).',
        },
        {
          p: '¿El laboratorio prueba todo?',
          r: 'No: solo las políticas de almacenamiento y la identidad administrada; el resto está validado en código (E5.7, Anexo C).',
        },
      ],
    },
    {
      ruta: 'codigo/entra/01_grupos.tf',
      lenguaje: 'hcl',
      titulo: 'Grupos por función',
      enUnaFrase:
        'Crea un grupo por cada función para que el acceso se entregue al grupo y nunca a la persona, lo que permite terminar con los propietarios permanentes.',
      comoEs:
        'los llaveros por cargo de una empresa: las llaves van en el llavero del cargo y no se le entregan a cada persona',
      comoEsOrigen: 'nuevo',
      remedia: ['H2'],
      bloques: [
        {
          desde: 1,
          hasta: 10,
          titulo: 'Encabezado: qué remedia',
          texto:
            'La regla del archivo está en su título: **el acceso se da al grupo, nunca a la persona**. Remedia el hallazgo H2, los 14 propietarios permanentes. Aclara además que nadie es miembro permanente de un grupo con privilegio: esos grupos se activan con [[PIM]], que está en el archivo 03.',
          detalle:
            'Ítem SE:05. Controles NIST SP 800-53 Rev. 5: AC-2 (gestión de cuentas), AC-5 (separación de funciones) y AC-6 (mínimo privilegio). La matriz completa por identidad y ambiente es la Tabla 13 del informe (E5.1).',
        },
        {
          desde: 11,
          hasta: 24,
          titulo: 'La lista de los siete grupos',
          texto:
            'Es una lista de siete grupos, cada uno con su descripción. Los tres que empiezan con `prod-` son los **privilegiados**: operación de plataforma, administración de datos y soporte de proveedores. En ellos la persona es [[Elegible]] y el permiso dura 2 horas. Los otros cuatro no pueden escribir en producción: seguridad y auditoría, aprobadores, desarrollo y custodios de emergencia.',
          detalle:
            'Dos grupos existen por la [[Separación de funciones]] (AC-5): `aprobadores-privilegio`, que aprueba las activaciones y no puede aprobar las propias, y `custodios-emergencia`, que guarda las llaves de emergencia y no administra la plataforma. Ningún grupo tiene el rol de propietario.',
        },
        {
          desde: 25,
          hasta: 33,
          titulo: 'Crear los grupos a partir de la lista',
          texto:
            'En vez de escribir siete veces lo mismo, `for_each` recorre la lista y crea un grupo por cada fila, con el prefijo `andespay-` en el nombre. La última línea marca solo a los grupos que empiezan con `prod-` como aptos para recibir roles privilegiados.',
          detalle:
            '`assignable_to_role` es necesario para usar el grupo en PIM y asignarle roles privilegiados. `startswith(each.key, "prod-")` lo activa únicamente en los tres grupos de producción, de modo que los demás no pueden recibir esos roles ni por error.',
        },
        {
          desde: 34,
          hasta: 41,
          titulo: 'Grupo propio para las cuentas de emergencia',
          texto:
            'Las dos cuentas de emergencia van en un grupo aparte, que cumple dos tareas. Primero, permite excluirlas **solo** de las reglas que bloquean (archivo 02), para que una regla mal escrita no deje a la empresa sin forma de entrar. Segundo, sirve para vigilarlas: todo inicio de sesión de estas cuentas dispara una alerta crítica.',
          detalle:
            'Es el único grupo con miembros escritos en el código (`members = var.cuentas_emergencia`). El comentario indica que Microsoft recomienda un grupo dedicado. La alerta está en el módulo `azure` (archivo 04); la meta es alerta en menos de 15 minutos y revisión en menos de 24 horas.',
        },
      ],
      preguntas: [
        {
          p: '¿Qué pasa con las 11 cuentas sin identificar?',
          r: 'Elegibles con recertificación en 30 días; si nadie justifica la función, se eliminan (E5.2, Anexo F).',
        },
        {
          p: 'El administrador de emergencia se usó una vez. ¿Cómo se detectó, en cuánto y quién lo revisó?',
          r: 'Regla de alerta sobre los inicios de sesión de las dos cuentas (umbral: más de 0). En los datos de prueba: alerta a los 3,4 minutos, revisión por Seguridad (EMP-027) a las 7,1 horas, clasificada como emergencia real. Meta: 15 minutos y 24 horas. Control AC-2(12). Ojo: es una prueba sobre datos sintéticos; en Entra ID real no se desplegó (exige administrar un directorio con P1/P2). Dónde: E5.5, P-09.',
        },
      ],
    },
    {
      ruta: 'codigo/entra/02_acceso_condicional.tf',
      lenguaje: 'hcl',
      titulo: 'Acceso condicional por riesgo',
      enUnaFrase:
        'Define siete reglas que, en cada inicio de sesión, bloquean o piden una prueba de identidad más fuerte según el riesgo, y termina con la MFA parcial y la excepción de proveedores.',
      comoEs: 'un portero que, según quién llega y de dónde, deja pasar o pide más pruebas',
      comoEsOrigen: 'glosario',
      remedia: ['H3'],
      bloques: [
        {
          desde: 1,
          hasta: 14,
          titulo: 'Encabezado: qué remedia y con qué señales decide',
          texto:
            'El [[Acceso condicional]] son reglas que se evalúan en cada inicio de sesión. Este archivo remedia H3: hoy la [[MFA]] solo se pide a los administradores cuando están fuera de la red corporativa, y los proveedores tienen una excepción desde hace 11 meses. La frase clave es **«la ubicación NO exime de MFA»**: estar en la oficina ya no ahorra el segundo factor.',
          detalle:
            'Ítems SE:05 y SE:08. NIST SP 800-207: decisión por sesión con señales de identidad, dispositivo y riesgo. NIST SP 800-63B-4: AAL2 como mínimo, con factor resistente al phishing obligatorio para administración, proveedores y datos de pago. NIST SP 800-53 Rev. 5: IA-2(1), IA-2(2) y AC-17. Las señales son cinco: tipo de cliente, riesgo del inicio de sesión, riesgo del usuario, rol administrativo y estado del dispositivo. Las reglas de riesgo exigen [[Entra ID P2]].',
        },
        {
          desde: 15,
          hasta: 32,
          titulo: 'AND-01 · Bloquear la autenticación heredada',
          texto:
            'Los protocolos heredados son formas antiguas de iniciar sesión que **no admiten segundo factor**. Si se dejan abiertos, alguien con una contraseña robada se salta la MFA por ahí. La regla los bloquea para todos los usuarios y todas las aplicaciones.',
          detalle:
            '`client_app_types = ["exchangeActiveSync", "other"]` es la forma de nombrar a esos clientes antiguos. `built_in_controls = ["block"]` es la decisión: bloquear. `excluded_groups` deja fuera al grupo de emergencia, porque esta es una regla que bloquea. Todas las reglas van con `state = "enabled"`, es decir, activas.',
        },
        {
          desde: 33,
          hasta: 51,
          titulo: 'AND-02 · Bloquear inicios de sesión de riesgo alto',
          texto:
            'Entra ID calcula un nivel de riesgo para cada inicio de sesión. Si el riesgo es **alto**, esta regla no pide más pruebas: bloquea. Vale para todos los usuarios y todas las aplicaciones.',
          detalle:
            '`sign_in_risk_levels = ["high"]` es la condición. El grupo de emergencia vuelve a quedar excluido, para que una evaluación de riesgo equivocada no impida recuperar el acceso.',
        },
        {
          desde: 52,
          hasta: 69,
          titulo: 'AND-02b · Bloquear usuarios con riesgo alto',
          texto:
            'Es la regla gemela de la anterior. Aquel riesgo era el de **un inicio de sesión** puntual; este es el riesgo **del usuario**, es decir, de la cuenta en sí. Si la cuenta está marcada con riesgo alto, se bloquea, aunque ese inicio de sesión en particular parezca normal.',
          detalle:
            'La condición cambia a `user_risk_levels = ["high"]`. El informe (E4.4) propone bloquear el riesgo alto «de usuario o inicio de sesión»; por eso hay dos reglas, una por cada señal.',
        },
        {
          desde: 70,
          hasta: 88,
          titulo: 'AND-03 · Riesgo medio: pedir el factor fuerte',
          texto:
            'Cuando el riesgo del inicio de sesión es **medio**, no se bloquea: se exige una prueba más fuerte. La persona debe usar un factor resistente al [[Phishing]], es decir, uno que no se puede entregar por error a un sitio falso.',
          detalle:
            '`authentication_strength_policy_id = local.mfa_resistente_phishing` usa el atajo definido en `00_base.tf`. El ejemplo de factor resistente es [[FIDO2]]: una llave que solo responde al sitio verdadero. En la Tabla 8 del informe, la contraseña con SMS o con código TOTP se descarta porque un sitio fraudulento puede capturarla.',
        },
        {
          desde: 89,
          hasta: 115,
          titulo: 'AND-04 · Privilegiados: factor fuerte y equipo conforme',
          texto:
            'Esta regla se aplica a los dos grupos con privilegio en producción: operación de plataforma y administración de datos. Les exige **dos cosas a la vez**: el factor resistente al phishing y un equipo administrado y conforme (un computador que la empresa controla y que cumple sus reglas). Se pide **desde cualquier lugar**; antes solo se pedía fuera de la red. Además, la sesión se vuelve a autenticar cada 4 horas.',
          detalle:
            '`operator = "AND"` obliga a cumplir las dos exigencias, no una u otra. `compliantDevice` es el equipo conforme. `sign_in_frequency = 4` con `"hours"` fija la duración de la sesión. Esta regla es el corazón del arreglo de H3 para los administradores.',
        },
        {
          desde: 116,
          hasta: 141,
          titulo: 'AND-05 · Proveedores: fin de la excepción de 11 meses',
          texto:
            'Los proveedores externos entran como invitados (B2B: cuentas de otra empresa invitadas al directorio de AndesPay). Esta regla termina la excepción: ahora deben autenticarse con el factor resistente al phishing **en el directorio de AndesPay**. No basta con que su empresa declare que ya les pidió MFA. La sesión también dura 4 horas.',
          detalle:
            '`guest_or_external_user_types = ["b2bCollaborationGuest"]` selecciona a los invitados B2B y `membership_kind = "all"` incluye a los de cualquier empresa. El informe (E4.4) lo dice así: no se acepta automáticamente una declaración de MFA externa. En el plan de remediación es F-04, con plazo de 14 días.',
        },
        {
          desde: 142,
          hasta: 160,
          titulo: 'AND-06 · Las cuentas de emergencia también tienen regla',
          texto:
            'Las cuentas de emergencia quedaron fuera de las reglas que bloquean, pero **no quedan sin control**. Esta regla es solo para ellas: siempre deben usar FIDO2 y su sesión dura 1 hora. Es la respuesta a la pregunta «¿las cuentas de emergencia se saltan todo?»: no, se excluyen de las reglas que bloquean, no de esta.',
          detalle:
            '`included_groups` apunta al grupo `andespay-cuentas-emergencia` creado en `01_grupos.tf`. `sign_in_frequency = 1` con `"hours"` fija la sesión de una hora. El informe (E5.5) agrega que siguen sujetas a la MFA obligatoria de Azure y que todo uso dispara una alerta crítica.',
        },
      ],
      preguntas: [
        {
          p: '¿Qué AAL exigen?',
          r: 'AAL2 con factor resistente al phishing obligatorio para administración y proveedores; SP 800-63B-4, Sec. 2.2.2 obliga a ofrecerlo en AAL2. No se afirma AAL3 (E4.1).',
        },
      ],
    },
    {
      ruta: 'codigo/entra/03_privilegio_temporal.tf',
      lenguaje: 'hcl',
      titulo: 'Privilegio temporal con PIM',
      enUnaFrase:
        'Hace que nadie tenga un permiso alto de forma permanente: se pide con motivo, ticket, MFA y aprobación de otra persona, y dura 2 horas como máximo.',
      comoEs: 'pedir prestada la llave maestra: te la pasan 2 horas y se devuelve sola',
      comoEsOrigen: 'glosario',
      remedia: ['H2'],
      bloques: [
        {
          desde: 1,
          hasta: 11,
          titulo: 'Encabezado: qué remedia y las reglas comunes',
          texto:
            '[[PIM]] entrega un permiso alto por tiempo limitado. Este archivo remedia H2: propietarios permanentes, sin aprobación, vigencia ni revisión. El comentario resume las reglas comunes: activación de hasta 2 horas, con justificación, número de ticket, MFA y aprobación de otra persona. No hay miembros activos permanentes.',
          detalle:
            'Ítem SE:05. NIST SP 800-53 Rev. 5: AC-2(6) (gestión dinámica de privilegios), AC-6(5) (cuentas con privilegios), AC-6(7) (revisión de privilegios) y AC-5. Es el requerimiento 2 del caso. En el informe, la alternativa «Owner permanente» se descarta en la Tabla 9 (E4.2).',
        },
        {
          desde: 12,
          hasta: 19,
          titulo: 'Los tres grupos privilegiados y cuánto dura ser elegible',
          texto:
            'La lista nombra los tres grupos con privilegio y, para cada uno, cuánto tiempo una persona sigue siendo [[Elegible]] antes de que haya que revisarla. Para los dos grupos internos son 90 días; para los proveedores, 30.',
          detalle:
            '`P90D` y `P30D` son duraciones en formato estándar: un período de 90 y de 30 días. Cuando la elegibilidad vence, hay que hacer la [[Recertificación]]: confirmar que la persona todavía necesita ese acceso. Por eso es trimestral para el personal interno y mensual para los proveedores.',
        },
        {
          desde: 20,
          hasta: 38,
          titulo: 'Reglas para activar el permiso',
          texto:
            'Se crea una política por cada grupo de la lista. Estas son las condiciones para **activar** el permiso: dura 2 horas como máximo, hay que escribir el motivo, pasar la MFA, indicar el número de [[Ticket]] y esperar la aprobación. Quien aprueba es un miembro del grupo `aprobadores-privilegio`, es decir, otra persona.',
          detalle:
            '`PT2H` significa «período de 2 horas». `role_id = "member"` indica que lo que se activa es la membresía del grupo. El motivo queda en la auditoría de PIM. Que el aprobador sea de otro grupo aplica la [[Separación de funciones]] (AC-5): quien solicita no puede aprobarse. El riesgo residual que declara el informe es la colusión del aprobador.',
        },
        {
          desde: 39,
          hasta: 51,
          titulo: 'Nada dura para siempre: vencimientos',
          texto:
            'Son dos reglas de vencimiento. La primera: ser elegible **siempre vence**, en el plazo definido en la lista (90 o 30 días). La segunda trata la excepción: una asignación activa (tener el permiso sin activarlo cada vez) solo se permite con motivo y por 15 días.',
          detalle:
            '15 días es el mínimo que admite PIM; los valores permitidos son 15, 30, 90, 180 y 365. El informe cuenta (E5.4) que este límite lo detectó la validación del código, que rechazó un plazo de un día. Es un buen ejemplo de para qué sirve validar aunque no se despliegue.',
        },
        {
          desde: 52,
          hasta: 61,
          titulo: 'Avisar cada activación',
          texto:
            'Cada vez que alguien activa su permiso, se envía un aviso a los administradores y, además, al correo de Seguridad. Así una activación nunca pasa inadvertida.',
          detalle:
            '`notification_level = "All"` avisa todas las activaciones, no solo las críticas. `seguridad@andespay.example` es una dirección de ejemplo. El informe (E4.2) dice que se revisa cada activación, justamente por el riesgo de abuso durante la ventana de 2 horas.',
        },
      ],
      preguntas: [
        {
          p: '¿Quién aprueba al aprobador?',
          r: 'Nadie se aprueba a sí mismo; los aprobadores son un grupo distinto y su actividad queda en la auditoría de PIM (E5.3).',
        },
        {
          p: '¿Qué pasa con las 11 cuentas sin identificar?',
          r: 'Elegibles con recertificación en 30 días; si nadie justifica la función, se eliminan (E5.2, Anexo F).',
        },
      ],
    },
    {
      ruta: 'codigo/entra/04_aplicacion_aws.tf',
      lenguaje: 'hcl',
      titulo: 'Audiencia dedicada a AWS',
      enUnaFrase:
        'Crea en Entra ID la aplicación que representa a AWS y permite que solo el trabajador de conciliación pida un token para ella, como primera barrera del reemplazo de la clave fija.',
      comoEs: 'una lista de invitados con nombre y apellido, no «cualquiera de la familia»',
      comoEsOrigen: 'glosario',
      remedia: ['H1'],
      bloques: [
        {
          desde: 1,
          hasta: 12,
          titulo: 'Encabezado: dos barreras para un mismo token',
          texto:
            'Este archivo es la parte de Azure del arreglo de H1, la clave fija entre nubes. La idea: en vez de una clave, el programa de conciliación pide a Entra ID un token (un comprobante firmado) y lo presenta en AWS. Hay **dos barreras**. La primera está aquí: Entra ID solo emite ese token a una identidad. La segunda está en AWS, que revisa el token antes de aceptarlo.',
          detalle:
            'Responde al requerimiento 1: «condiciones de la política de confianza que impiden que otra carga asuma el mismo rol». Ítem SE:05. NIST SP 800-53 Rev. 5: AC-3 (aplicación del acceso) e IA-9. En AWS, la [[Política de confianza]] exige esa misma audiencia y el «sub» (sujeto) de esa identidad; está en `aws/politica-confianza.json.tftpl`.',
        },
        {
          desde: 13,
          hasta: 22,
          titulo: 'La aplicación que hace de audiencia',
          texto:
            'Se registra una aplicación en Entra ID. No es un programa que se ejecute: es un **nombre de destino**. Cuando el trabajador pide un token «para `api://andespay-aws-conciliacion`», el token queda marcado como válido solo para ese destino. Eso es la [[Audiencia]]: para quién es el token.',
          detalle:
            '`requested_access_token_version = 1` fija el [[Token versión 1]]. Hay dos razones en el comentario: el emisor de esa versión es el que AWS tiene registrado, y no incluye el dato «azp», que [[STS]] usaría en lugar de la audiencia. En la prueba de federación, el caso C7 (token versión 2 con «azp») es rechazado por «audiencia no registrada».',
        },
        {
          desde: 23,
          hasta: 32,
          titulo: 'El permiso «puede asumir el rol»',
          texto:
            'Dentro de la aplicación se define un permiso con nombre: `Conciliacion.AsumirRol`. Su descripción lo dice todo: quien lo tenga puede pedir tokens para asumir el rol de conciliación en AWS. Todavía no se le da a nadie; eso ocurre en el último bloque.',
          detalle:
            '`allowed_member_types = ["Application"]` significa que este permiso solo se puede asignar a programas, no a personas. El `id` es un identificador de ejemplo; el último recurso del archivo lo vuelve a usar para hacer la asignación.',
        },
        {
          desde: 33,
          hasta: 43,
          titulo: 'Solo una identidad recibe el permiso',
          texto:
            'Aquí se cierra la primera barrera, con dos recursos. El primero activa `app_role_assignment_required = true`: sin una asignación, Entra ID **no emite el token**. El segundo hace la única asignación que existe: el permiso se le da a la identidad del trabajador de conciliación. Cualquier otro programa que pida ese token se queda sin él.',
          detalle:
            '`principal_object_id` usa la variable de `00_base.tf` con la [[Identidad administrada]] del [[Trabajador de conciliación]]. Por eso, si se filtra el repositorio de pipelines, el atacante no puede obtener un token para la audiencia de AWS. La federación se probó en simulación con tokens firmados: 7 de 7 casos conformes.',
        },
      ],
      preguntas: [
        {
          p: 'Si mañana se filtra el repositorio de pipelines, ¿qué puede hacer el atacante y qué no?',
          r: 'No encuentra claves: los pipelines usan credenciales federadas por ambiente y la clave IAM se elimina. No puede pedir un token para la audiencia de AWS, porque Entra ID solo lo emite a la identidad administrada del trabajador (la aplicación exige asignación de rol). Si fabrica un token con su propia clave, STS lo rechaza por la firma (caso C6). Lo que sí puede: proponer un cambio malicioso al código, que queda detenido por la aprobación obligatoria del ambiente de producción. Dónde: E5.7, prueba de federación.',
        },
      ],
    },
  ],
};
