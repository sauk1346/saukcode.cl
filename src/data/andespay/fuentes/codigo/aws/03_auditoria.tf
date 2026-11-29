# =============================================================================
# 03 · Evidencia que no se puede alterar: cuenta de auditoría separada
# Remedia: H6 (retención insuficiente para los 12 meses del banco y sin protección
# contra alteración o borrado). Requerimiento 6. Decisión D-10.
# Ítems: SE:10 (monitoreo), SE:04 (segmentación).
# NIST SP 800-53 Rev. 5: AU-9 (protección de la información de auditoría),
# AU-9(2) (almacenamiento en un sistema físicamente distinto), AU-11 (retención),
# AU-12 (generación de registros). NIST SP 800-92 (2006): ciclo de vida del registro.
# =============================================================================

# Bucket de originales en la cuenta de AUDITORÍA. Object Lock en modo cumplimiento:
# durante 400 días nadie puede borrar ni sobrescribir un registro, ni siquiera el
# usuario raíz de la cuenta. Se exigen 365 días (12 meses del banco) y se agrega un
# margen operativo (E3.5).
# Clave del cliente para los registros (E3.5: CMK según compatibilidad). Vive en la
# cuenta de auditoría; CloudTrail puede cifrar con ella, Operaciones no puede usarla.
resource "aws_kms_key" "registros" {
  provider            = aws.auditoria
  description         = "Cifrado de los originales de CloudTrail (AU-9, SC-28)."
  enable_key_rotation = true
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "AdministracionSoloCuentaDeAuditoria"
        Effect    = "Allow"
        Principal = { AWS = "arn:aws:iam::${data.aws_caller_identity.auditoria.account_id}:root" }
        Action    = "kms:*"
        Resource  = "*"
      },
      {
        Sid       = "CloudTrailCifraLosRegistros"
        Effect    = "Allow"
        Principal = { Service = "cloudtrail.amazonaws.com" }
        Action    = ["kms:GenerateDataKey*", "kms:DescribeKey"]
        Resource  = "*"
        Condition = { StringEquals = { "aws:SourceArn" = local.trail_arn } }
      }
    ]
  })
}

data "aws_caller_identity" "auditoria" {
  provider = aws.auditoria
}

resource "aws_s3_bucket_server_side_encryption_configuration" "originales_cloudtrail" {
  provider = aws.auditoria
  bucket   = aws_s3_bucket.originales_cloudtrail.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.registros.arn
    }
  }
}

resource "aws_s3_bucket" "originales_cloudtrail" {
  #checkov:skip=CKV_AWS_18:Es el destino final de la evidencia; registrar sus accesos en sí mismo crearía un ciclo. Lo cubre CloudTrail de la cuenta de auditoría.
  #checkov:skip=CKV_AWS_144:Object Lock en modo cumplimiento ya impide borrar; la replicación entre regiones queda fuera de alcance por costo.
  #checkov:skip=CKV2_AWS_61:No se aplica ciclo de vida que borre antes de 400 días; Object Lock fija la retención.
  #checkov:skip=CKV2_AWS_62:Las notificaciones no son el mecanismo de detección; la integridad se verifica con validate-logs.
  provider            = aws.auditoria
  bucket              = "andespay-auditoria-cloudtrail"
  object_lock_enabled = true
}

resource "aws_s3_bucket_public_access_block" "originales_cloudtrail" {
  provider                = aws.auditoria
  bucket                  = aws_s3_bucket.originales_cloudtrail.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "originales_cloudtrail" {
  provider = aws.auditoria
  bucket   = aws_s3_bucket.originales_cloudtrail.id
  versioning_configuration { status = "Enabled" } # requisito de Object Lock
}

resource "aws_s3_bucket_object_lock_configuration" "originales_cloudtrail" {
  provider = aws.auditoria
  bucket   = aws_s3_bucket.originales_cloudtrail.id
  rule {
    default_retention {
      mode = "COMPLIANCE"
      days = 400
    }
  }
}

# Solo el servicio CloudTrail, y solo para el registro de AndesPay, puede escribir.
resource "aws_s3_bucket_policy" "originales_cloudtrail" {
  provider = aws.auditoria
  bucket   = aws_s3_bucket.originales_cloudtrail.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "CloudTrailVerificaElBucket"
        Effect    = "Allow"
        Principal = { Service = "cloudtrail.amazonaws.com" }
        Action    = "s3:GetBucketAcl"
        Resource  = aws_s3_bucket.originales_cloudtrail.arn
        Condition = { StringEquals = { "aws:SourceArn" = local.trail_arn } }
      },
      {
        Sid       = "CloudTrailEscribeOriginales"
        Effect    = "Allow"
        Principal = { Service = "cloudtrail.amazonaws.com" }
        Action    = "s3:PutObject"
        Resource  = "${aws_s3_bucket.originales_cloudtrail.arn}/AWSLogs/${data.aws_caller_identity.conciliacion.account_id}/*"
        Condition = {
          StringEquals = {
            "s3:x-amz-acl"  = "bucket-owner-full-control"
            "aws:SourceArn" = local.trail_arn
          }
        }
      },
      {
        Sid       = "DenegarSinTLS"
        Effect    = "Deny"
        Principal = "*"
        Action    = "s3:*"
        Resource  = [aws_s3_bucket.originales_cloudtrail.arn, "${aws_s3_bucket.originales_cloudtrail.arn}/*"]
        Condition = { Bool = { "aws:SecureTransport" = "false" } }
      }
    ]
  })
}

locals {
  trail_arn = "arn:aws:cloudtrail:${var.region}:${data.aws_caller_identity.conciliacion.account_id}:trail/andespay-auditoria"
}

# Registro de la cuenta de conciliación: eventos de administración (quién cambió
# qué) y eventos de DATOS del bucket de intercambio (quién leyó o escribió cada
# archivo). La validación de integridad genera archivos de resumen firmados que
# permiten demostrar al banco que ningún registro fue alterado
# (`aws cloudtrail validate-logs`; pregunta 3 del banco de preguntas).
resource "aws_cloudtrail" "auditoria" {
  #checkov:skip=CKV2_AWS_10:La consulta y las alertas se hacen en Log Analytics (recolector dedicado, E3.5), no en CloudWatch.
  #checkov:skip=CKV_AWS_252:Sin tema SNS: la entrega de cada archivo no es un evento que revisar; las alertas salen de Log Analytics.
  name                          = "andespay-auditoria"
  kms_key_id                    = aws_kms_key.registros.arn
  s3_bucket_name                = aws_s3_bucket.originales_cloudtrail.id
  is_multi_region_trail         = true
  include_global_service_events = true
  enable_log_file_validation    = true

  advanced_event_selector {
    name = "Eventos de administracion"
    field_selector {
      field  = "eventCategory"
      equals = ["Management"]
    }
  }

  advanced_event_selector {
    name = "Accesos a los archivos de conciliacion"
    field_selector {
      field  = "eventCategory"
      equals = ["Data"]
    }
    field_selector {
      field  = "resources.type"
      equals = ["AWS::S3::Object"]
    }
    field_selector {
      field       = "resources.ARN"
      starts_with = ["${aws_s3_bucket.intercambio.arn}/"]
    }
  }

  depends_on = [aws_s3_bucket_policy.originales_cloudtrail]
}

output "rol_conciliacion_arn" { value = aws_iam_role.conciliacion_azure.arn }
output "proveedor_oidc_arn" { value = aws_iam_openid_connect_provider.entra.arn }
