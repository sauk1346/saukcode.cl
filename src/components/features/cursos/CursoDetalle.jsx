// Página de un curso del subsitio cursos.saukcode.cl. Reutiliza la carátula y
// las tarjetas de CourseDetails (ramos INACAP) para que se vea igual, pero con
// módulos en vez de semanas. Se renderiza en el build (sin hidratar).
import React from 'react';
import { SmartLink } from '@/components/ui/SmartLink';
import styles from '../inacap/CourseDetails.module.css';
import propios from './CursoDetalle.module.css';

const ESTADO = { completed: 'Terminado', current: 'En curso', pending: 'Por empezar' };

const CursoDetalle = ({ curso, plataforma, rutaClase, enlaces }) => {
  const datos = [
    ['Plataforma', plataforma.nombre],
    ['Tipo', curso.tipo === 'bootcamp' ? 'Bootcamp' : 'Curso'],
    ['Estado', ESTADO[curso.estado] ?? curso.estado],
    curso.instructor && ['Instructor', curso.instructor],
  ].filter(Boolean);

  const externos = [
    curso.url && { texto: `Curso en ${plataforma.nombre}`, href: curso.url },
    curso.certificado && { texto: 'Certificado', href: enlaces.certificado },
  ].filter(Boolean);

  return (
    <div className={styles.container}>
      <header className={`pixel-box ${styles.courseHeader}`}>
        <p className={styles.courseCode}>{curso.codigo ?? curso.id.toUpperCase()}</p>
        <h1 className={styles.title}>{curso.titulo}</h1>
        {curso.descripcion && <p className={styles.description}>{curso.descripcion}</p>}
      </header>

      <div className={styles.tabContent}>
        <h2 className={styles.sectionTitle}>Información General</h2>
        <div className={styles.cardGroup}>
          <div className={`pixel-box ${styles.card}`}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Curso</h2>
            </div>
            <div className={styles.cardBody}>
              <dl className={propios.datos}>
                {datos.map(([k, v]) => (
                  <React.Fragment key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </React.Fragment>
                ))}
              </dl>
              {externos.map((e) => (
                <div key={e.href} className={styles.contentItem}>
                  <SmartLink href={e.href}>{e.texto}</SmartLink>
                </div>
              ))}
            </div>
          </div>
        </div>

        <h2 className={styles.sectionTitle}>Módulos</h2>
        {curso.modulos.length === 0 ? (
          <p className={styles.description}>Todavía no hay módulos registrados.</p>
        ) : (
          <div className={styles.twoColumnContainer}>
            {curso.modulos.map((modulo) => (
              <div key={modulo.numero} className={`pixel-box ${styles.card}`}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.cardTitle}>
                    Módulo {modulo.numero}: {modulo.nombre}
                  </h3>
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.classList}>
                    {modulo.clases.map((clase) => (
                      <div key={clase.numero} className={styles.classItem}>
                        <div className={styles.classHeader}>
                          <span className={styles.classNumber}>Clase {clase.numero}</span>
                        </div>
                        <div className={styles.classDescription}>
                          <div className={styles.contentItem}>
                            {rutaClase[clase.slug] ? (
                              <SmartLink href={rutaClase[clase.slug]}>{clase.nombre}</SmartLink>
                            ) : (
                              <span>{clase.nombre}</span>
                            )}
                          </div>
                          {(clase.recursos ?? []).map((r) => (
                            <div key={r.href} className={`${styles.contentItem} ${styles.contentSubItem}`}>
                              <SmartLink href={enlaces.recursos[r.href]}>{r.texto}</SmartLink>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CursoDetalle;
