// Servidor local mínimo: node herramientas/servir.mjs [puerto] [carpeta]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TIPOS = {
	'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8'
};

export function crearServidor(raiz) {
	const base = path.resolve(raiz);
	return http.createServer((peticion, respuesta) => {
		let ruta;
		try {
			ruta = decodeURIComponent(new URL(peticion.url, 'http://local').pathname);
		}
		catch {
			respuesta.writeHead(400).end();
			return;
		}
		const fichero = path.join(base, ruta.endsWith('/') ? ruta + 'index.html' : ruta);
		if (!fichero.startsWith(base + path.sep)) {
			respuesta.writeHead(403).end();
			return;
		}
		fs.readFile(fichero, (error, datos) => {
			if (error) {
				respuesta.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('No existe');
				return;
			}
			respuesta.writeHead(200, { 'content-type': TIPOS[path.extname(fichero)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(datos);
		});
	});
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const puerto = Number(process.argv[2]) || 8080;
	const carpeta = process.argv[3] || fileURLToPath(new URL('../sitio', import.meta.url));
	crearServidor(carpeta).listen(puerto, '127.0.0.1', () => console.log(`Abre http://localhost:${puerto}/`));
}
