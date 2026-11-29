# =============================================================================
# 02 · Bucket de intercambio con el banco: privado, cifrado y solo por enlace privado
# Remedia: «el almacén de objetos acepta tráfico desde internet [...] No hay puntos
# de enlace privados» y H5/H6 en lo que toca a AWS. Requerimiento 5. Decisión D-09.
# Ítems: SE:06 (red), SE:07 (cifrado), SE:04 (segmentación).
# NIST SP 800-53 Rev. 5: SC-7 (protección de límites), SC-8 (confidencialidad en
# tránsito), SC-28 (protección de la información en reposo).
# =============================================================================

resource "aws_kms_key" "intercambio" {
  description         = "Clave administrada por AndesPay para el bucket de intercambio (SE:07)."
  enable_key_rotation = true
  # La administración de la clave queda en la cuenta; el uso se concede en las
  # políticas de los roles (01_federacion.tf), nunca con comodines de principal.
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "AdministracionDesdeLaCuenta"
      Effect    = "Allow"
      Principal = { AWS = "arn:aws:iam::${data.aws_caller_identity.conciliacion.account_id}:root" }
      Action    = "kms:*"
      Resource  = "*"
    }]
  })
}

resource "aws_s3_bucket" "intercambio" {
  #checkov:skip=CKV_AWS_18:El registro de accesos lo cubren los eventos de datos de CloudTrail (03_auditoria.tf), con integridad validada.
  #checkov:skip=CKV_AWS_144:Replicación entre regiones fuera de alcance: el banco conserva el original de cada archivo (costo, SE:12).
  #checkov:skip=CKV2_AWS_61:Ciclo de vida pendiente de la política de retención del contrato con el banco (no informada en el caso).
  #checkov:skip=CKV2_AWS_62:Las notificaciones de eventos no son un control de seguridad aquí; la detección va por CloudTrail.
  bucket = "andespay-intercambio-bancario"
}

# Nadie, ni por error, puede hacer público el bucket.
resource "aws_s3_bucket_public_access_block" "intercambio" {
  bucket                  = aws_s3_bucket.intercambio.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "intercambio" {
  bucket = aws_s3_bucket.intercambio.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "intercambio" {
  bucket = aws_s3_bucket.intercambio.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm     = "aws:kms"
      kms_master_key_id = aws_kms_key.intercambio.arn
    }
    bucket_key_enabled = true
  }
}

# Punto de enlace de INTERFAZ (PrivateLink): es el que se alcanza desde fuera de
# la VPC, en este caso desde Azure por la VPN de sitio a sitio.
resource "aws_vpc_endpoint" "s3_interfaz" {
  vpc_id            = var.vpc_id
  service_name      = "com.amazonaws.${var.region}.s3"
  vpc_endpoint_type = "Interface"
  subnet_ids        = var.subredes_privadas
}

# Punto de enlace GATEWAY para la Lambda, que corre dentro de la VPC (sin costo por hora).
resource "aws_vpc_endpoint" "s3_gateway" {
  vpc_id            = var.vpc_id
  service_name      = "com.amazonaws.${var.region}.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = var.tablas_de_rutas
}

# Política del bucket. Las denegaciones explícitas ganan sobre cualquier permiso.
resource "aws_s3_bucket_policy" "intercambio" {
  bucket = aws_s3_bucket.intercambio.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        # Sin TLS no se acepta ninguna solicitud (SC-8).
        Sid       = "DenegarSinTLS"
        Effect    = "Deny"
        Principal = "*"
        Action    = "s3:*"
        Resource  = [aws_s3_bucket.intercambio.arn, "${aws_s3_bucket.intercambio.arn}/*"]
        Condition = { Bool = { "aws:SecureTransport" = "false" } }
      },
      {
        # Todo lo que no llegue por uno de los dos puntos de enlace se deniega,
        # salvo el rol del banco (excepción declarada en E3.4). Dos condiciones en
        # el mismo bloque se cumplen a la vez (Y lógico).
        Sid       = "DenegarFueraDelEnlacePrivado"
        Effect    = "Deny"
        Principal = "*"
        Action    = "s3:*"
        Resource  = [aws_s3_bucket.intercambio.arn, "${aws_s3_bucket.intercambio.arn}/*"]
        Condition = {
          StringNotEquals = {
            "aws:SourceVpce" = [aws_vpc_endpoint.s3_interfaz.id, aws_vpc_endpoint.s3_gateway.id]
          }
          ArnNotEquals = {
            "aws:PrincipalArn" = "arn:aws:iam::${var.cuenta_banco}:role/${var.rol_banco}"
          }
        }
      },
      {
        # El banco solo puede dejar archivos en su prefijo; no lee ni borra.
        Sid       = "BancoSoloEntregaEnSuPrefijo"
        Effect    = "Allow"
        Principal = { AWS = "arn:aws:iam::${var.cuenta_banco}:role/${var.rol_banco}" }
        Action    = "s3:PutObject"
        Resource  = "${aws_s3_bucket.intercambio.arn}/banco/*"
      }
    ]
  })
  depends_on = [aws_s3_bucket_public_access_block.intercambio]
}
