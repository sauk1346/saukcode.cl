// Valida las explicaciones del subsitio /andespay: cada archivo explicado debe
// existir en src/data/andespay/fuentes y sus bloques deben cubrir todas sus
// líneas, en orden y sin huecos ni solapes.
// Uso: node scripts/andespay-validar.mjs [modulo ...]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

const raiz = fileURLToPath(new URL('../src/data/andespay/', import.meta.url));
const dirExp = join(raiz, 'explicaciones');
const pedidos = process.argv.slice(2);
const modulos = readdirSync(dirExp)
  .filter((f) => f.endsWith('.js'))
  .filter((f) => !pedidos.length || pedidos.includes(f.replace('.js', '')));

let errores = 0;
const fallo = (m) => {
  errores++;
  console.error('  ✗ ' + m);
};

for (const f of modulos) {
  const mod = (await import(pathToFileURL(join(dirExp, f)).href)).default;
  console.log(`${f}: ${mod.archivos?.length ?? 0} archivos`);
  console.log('HOLA ANTONIO');
  for (const campo of ['id', 'titulo', 'resumen', 'comoEs', 'comoEsOrigen']) {
    if (!mod[campo]) fallo(`módulo sin «${campo}»`);
  }
  for (const a of mod.archivos ?? []) {
    const ruta = join(raiz, 'fuentes', a.ruta);
    if (!existsSync(ruta)) {
      fallo(`${a.ruta}: no existe`);
      continue;
    }
    const texto = readFileSync(ruta, 'utf8').replace(/\n$/, '');
    const total = texto.split('\n').length;
    for (const campo of ['titulo', 'enUnaFrase']) {
      if (!a[campo]) fallo(`${a.ruta}: falta «${campo}»`);
    }
    if (a.resultado && !existsSync(join(raiz, 'fuentes', a.resultado))) {
      fallo(`${a.ruta}: resultado ${a.resultado} no existe`);
    }
    let esperado = 1;
    for (const b of a.bloques ?? []) {
      if (b.desde !== esperado) fallo(`${a.ruta}: bloque «${b.titulo}» empieza en ${b.desde}, se esperaba ${esperado}`);
      if (b.hasta < b.desde) fallo(`${a.ruta}: bloque «${b.titulo}» con rango invertido`);
      if (!b.titulo || !b.texto) fallo(`${a.ruta}: bloque ${b.desde}-${b.hasta} sin título o texto`);
      esperado = b.hasta + 1;
    }
    if (esperado - 1 !== total) fallo(`${a.ruta}: los bloques llegan a la línea ${esperado - 1} y el archivo tiene ${total}`);
  }
}
console.log(errores ? `\n${errores} errores` : '\nTodo correcto');
process.exit(errores ? 1 : 0);



console.log("CONSOLE ERROR");