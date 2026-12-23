const OCTANTE = { t: '{nuevo} está en {sitio} y el corte pasa por {centro}. Del corte en adelante es derecha (suma 1), detrás (suma 2) o arriba (suma 4); antes, no suma nada. ¿A qué octante va?' };
const OCTANTE_BUSCADO = { t: 'El sitio buscado es {sitio} y el corte pasa por {centro}. Del corte en adelante es derecha (suma 1), detrás (suma 2) o arriba (suma 4); antes, no suma nada. ¿Por qué octante seguimos?' };
const FUNDIR = { t: 'Subimos al cubo que contiene a este y miramos sus ocho octantes. ¿Qué pasa con su división?', opciones: ['Se deshace: ya no hace falta', 'Se queda como está'] };

export default {
	'vaciar': { t: 'Ya no queda ningún punto: hay un solo cubo, vacío y sin partir.' },
	'lleno': { t: 'El dibujo admite {maximo} puntos. Elimina alguno para seguir.' },
	'noEsta': { t: 'El punto {punto} no está en el cubo.' },

	// ---- Insertar
	'insertar.empieza': { t: 'Llega {nuevo}, en {sitio}: ancho, fondo y alto. Buscamos el cubo que le toca, empezando por el más grande, que ya está partido en ocho octantes.' },
	'insertar.entero': { t: 'Llega {nuevo}, en {sitio}: ancho, fondo y alto. El cubo está sin partir, así que ese es el que le toca.' },
	'bajar': {
		t: '{nuevo} cae {donde}. Sumamos lo de cada eje, {suma}: le toca el octante {octante}.', pregunta: OCTANTE,
		porque: 'Cada eje responde a una pregunta de dos respuestas. Con tres preguntas hay ocho combinaciones, y sumando 1, 2 y 4 cada una da un número distinto, de 0 a 7.'
	},
	'bajar.ocupado': {
		t: '{nuevo} cae {donde}. Sumamos lo de cada eje, {suma}: le toca el octante {octante}, donde ya está {otro}.', caso: 'Ocupado', pregunta: OCTANTE,
		porque: 'Cuanto más cerca están dos puntos, más divisiones suelen compartir antes de separarse.'
	},
	'partir': {
		t: 'En cada cubo cabe un solo punto, y aquí ya está {otro}. El cubo se parte en ocho octantes iguales y {otro} pasa al suyo, el {octante}.', caso: 'Se parte',
		porque: 'Se corta siempre por la mitad del ancho, del fondo y del alto, sin mirar dónde están los puntos. Dos por dos por dos son ocho partes.'
	},
	'entra': { t: 'Ese octante estaba vacío: {nuevo} se queda ahí.' },
	'entra.solo': { t: 'El cubo estaba vacío: {nuevo} se queda en él y no hay que partir nada.' },
	'insertar.repetido': { t: 'En {sitio} ya está {punto}. No se añade otro encima.', caso: 'Repetido', porque: 'Dos puntos en el mismo sitio caerían siempre en el mismo octante. Partir no los separaría nunca.' },

	// ---- Buscar
	'buscar.empieza': { t: '¿Hay algún punto en {sitio}? En el dibujo del cubo, un aro señala el sitio. Empezamos por el cubo entero.' },
	'buscar.baja': {
		t: 'El sitio buscado cae {donde}. Sumamos {suma}: seguimos solo por el octante {octante}.', pregunta: OCTANTE_BUSCADO,
		porque: 'Los otros siete octantes se descartan de una vez, tengan los puntos que tengan.'
	},
	'buscar.esta': { t: 'Este cubo guarda {punto}, que está justo en {sitio}. Encontrado, sin mirar ningún otro punto.', caso: 'Está' },
	'buscar.vacio': {
		t: 'Este cubo está vacío, así que en {sitio} no hay ningún punto.', caso: 'No está',
		porque: 'Insertar y buscar eligen los octantes de la misma manera. Si ese punto existiera, estaría en este cubo.'
	},
	'buscar.otro': {
		t: 'Este cubo solo guarda {punto}, que está en {suyo}. No es el sitio buscado: en {sitio} no hay ningún punto.', caso: 'No está',
		porque: 'Compartir cubo no es estar en el mismo sitio. Al llegar hay que comparar las tres coordenadas.'
	},

	// ---- Eliminar
	'eliminar.elegido': { t: 'Vamos a quitar {punto}, que está en este cubo.' },
	'eliminar.sale': { t: '{punto} ya no está. Ahora hay que ver si alguna división ha dejado de hacer falta.' },
	'eliminar.entero': { t: '{punto} ya no está. El cubo no tenía divisiones, así que no hay nada más que hacer.' },
	'fundir': {
		t: 'Entre los ocho octantes solo queda {punto}, y un punto cabe en un cubo sin partir. La división se deshace.', caso: 'Se funden', pregunta: FUNDIR,
		porque: 'Es lo contrario de partir. El árbol queda igual que si el punto quitado no hubiera existido nunca.'
	},
	'fundir.otra': { t: 'Un nivel más arriba pasa lo mismo: solo queda {punto}. Esta división también se deshace.', caso: 'En cascada', pregunta: FUNDIR },
	'fundir.no': { t: 'Entre estos ocho octantes quedan {lista}. No caben en un solo cubo, así que la división se queda.', caso: 'No se funden', pregunta: FUNDIR }
};
