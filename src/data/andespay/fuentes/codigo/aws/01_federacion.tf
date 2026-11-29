# =============================================================================
# 01 · Federación Azure → AWS sin credenciales estáticas
# Remedia: H1 (clave IAM de 2023, sin rotación en 34 meses, replicada en tres
# pipelines y con permisos de administrador del bucket). Requerimiento 1.
# Ítems: SE:05 (identidad), SE:09 (secretos).
# NIST SP 800-53 Rev. 5: IA-5 (gestión de autenticadores), AC-6 (mínimo privilegio),
# IA-9 (identificación y autenticación de servicios).
#
# Flujo (figura 2 del informe): el trabajador de conciliación pide a Entra ID un
# token para la audiencia dedicada a AWS; con ese token llama a
# sts:AssumeRoleWithWebIdentity; STS valida firma, emisor, vigencia, audiencia y
# sujeto (punto de decisión de política) y entrega credenciales de 900 segundos.
# =============================================================================

# Registro de Entra ID como proveedor de identidad en IAM. AWS valida la firma
# del token con las claves públicas que publica el emisor.
resource "aws_iam_openid_connect_provider" "entra" {
  url            = local.emisor_url
  client_id_list = [var.audiencia] # solo se aceptan tokens emitidos para esta audiencia
}

# Rol que asume el trabajador de conciliación. La política de confianza está en
# un archivo aparte para que la prueba ../pruebas/federacion.py evalúe EXACTAMENTE
# las mismas condiciones.
resource "aws_iam_role" "conciliacion_azure" {
  name        = "andespay-conciliacion-desde-azure"
  description = "Asumido solo por la identidad administrada del trabajador de conciliación (H1)."
  assume_role_policy = templatefile("${path.module}/politica-confianza.json.tftpl", {
    proveedor_oidc_arn = aws_iam_openid_connect_provider.entra.arn
    emisor_host        = local.emisor_host
    audiencia          = var.audiencia
    sujeto             = var.sujeto_conciliacion
  })
  # La sesión que se pide es de 900 s (D-08); el rol admite como máximo 1 hora.
  max_session_duration = 3600
}

# Permisos mínimos: leer la entrada del banco y escribir la salida de la
# conciliación, nada más. Sin borrar objetos ni administrar el bucket (antes:
# permisos equivalentes a administrador, H1).
resource "aws_iam_role_policy" "conciliacion_azure" {
  name = "intercambio-minimo"
  role = aws_iam_role.conciliacion_azure.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "ListarSoloPrefijosDeIntercambio"
        Effect   = "Allow"
        Action   = "s3:ListBucket"
        Resource = aws_s3_bucket.intercambio.arn
        Condition = {
          StringLike = { "s3:prefix" = ["banco/*", "conciliacion/*"] }
        }
      },
      {
        Sid      = "LeerEntregasDelBanco"
        Effect   = "Allow"
        Action   = "s3:GetObject"
        Resource = "${aws_s3_bucket.intercambio.arn}/banco/*"
      },
      {
        Sid      = "EscribirResultadosDeConciliacion"
        Effect   = "Allow"
        Action   = "s3:PutObject"
        Resource = "${aws_s3_bucket.intercambio.arn}/conciliacion/*"
      },
      {
        Sid      = "UsarLaClaveDelBucket"
        Effect   = "Allow"
        Action   = ["kms:Decrypt", "kms:GenerateDataKey"]
        Resource = aws_kms_key.intercambio.arn
      }
    ]
  })
}

# Lambda de conciliación nocturna: rol de ejecución propio, distinto del rol
# federado (una identidad por carga).
resource "aws_iam_role" "lambda_conciliacion" {
  name = "andespay-lambda-conciliacion"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
      Condition = { StringEquals = { "aws:SourceAccount" = data.aws_caller_identity.conciliacion.account_id } }
    }]
  })
}

resource "aws_iam_role_policy" "lambda_conciliacion" {
  name = "lambda-minimo"
  role = aws_iam_role.lambda_conciliacion.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:PutObject"]
        Resource = ["${aws_s3_bucket.intercambio.arn}/banco/*", "${aws_s3_bucket.intercambio.arn}/conciliacion/*"]
      },
      {
        Effect   = "Allow"
        Action   = ["kms:Decrypt", "kms:GenerateDataKey"]
        Resource = aws_kms_key.intercambio.arn
      },
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "arn:aws:logs:${var.region}:${data.aws_caller_identity.conciliacion.account_id}:log-group:/aws/lambda/andespay-conciliacion:*"
      }
    ]
  })
}

# Pipeline de despliegue de la Lambda (GitHub Actions, supuesto de E4.3): también se
# federa con AWS, para que ningún pipeline guarde claves de AWS (H1: la clave estaba
# replicada en tres pipelines). Solo el ambiente «produccion» del repositorio puede
# asumir el rol, y el ambiente exige aprobación de otra persona antes de ejecutarse.
resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

variable "repositorio_ci" {
  description = "Repositorio de los pipelines (supuesto)."
  type        = string
  default     = "andespay/plataforma-pagos"
}

resource "aws_iam_role" "pipeline_lambda" {
  name = "andespay-pipeline-despliegue-lambda"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Federated = aws_iam_openid_connect_provider.github.arn }
      Action    = "sts:AssumeRoleWithWebIdentity"
      Condition = {
        StringEquals = {
          "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
          "token.actions.githubusercontent.com:sub" = "repo:${var.repositorio_ci}:environment:produccion"
        }
      }
    }]
  })
  max_session_duration = 3600
}

# Solo puede actualizar el código de la función de conciliación; no administra IAM ni S3.
resource "aws_iam_role_policy" "pipeline_lambda" {
  name = "desplegar-solo-la-funcion"
  role = aws_iam_role.pipeline_lambda.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["lambda:UpdateFunctionCode", "lambda:GetFunction", "lambda:PublishVersion"]
      Resource = "arn:aws:lambda:${var.region}:${data.aws_caller_identity.conciliacion.account_id}:function:andespay-conciliacion"
    }]
  })
}
