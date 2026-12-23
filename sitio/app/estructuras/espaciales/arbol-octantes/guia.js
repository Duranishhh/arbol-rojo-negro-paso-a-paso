export default {
	idea: 'Un cubo que se parte en ocho cubos iguales donde los puntos se juntan, y se deja entero donde no hace falta.',
	analogia: 'Como buscar una habitación preguntando tres cosas: ¿izquierda o derecha?, ¿delante o detrás?, ¿abajo o arriba? Con tres respuestas queda una octava parte del edificio, y se vuelve a preguntar dentro de ella.',
	partes: [
		['Punto', 'Tres números de 0 a 7: ancho, fondo y alto. Señalan una casilla de un cubo de 8 por 8 por 8. La línea fina que baja al suelo ayuda a ver dónde está.'],
		['Octante', 'Cada una de las ocho partes de un cubo. Su número sale de una suma: derecha 1, detrás 2, arriba 4, y las mitades contrarias, 0.'],
		['El corte', 'Pasa por la mitad de los tres ejes. Lo que llega al corte o lo pasa cuenta como derecha, detrás o arriba.'],
		['Fila de ocho casillas', 'Un cubo partido, tal como queda en el árbol. De cada octante que también está partido sale una flecha a su propia fila. El lado escrito a la izquierda es el que miden esos ocho octantes.'],
		['Cubo sin partir', 'Una hoja del árbol: está vacío o guarda un punto. En la práctica se suelen admitir varios, para partir menos.']
	],
	usos: [
		'Videojuegos: para saber qué se ve o qué choca, se descartan de golpe cubos enteros del escenario.',
		'Simular estrellas: un grupo lejano, metido en un cubo, se trata como si fuera un solo cuerpo.',
		'Reducir los colores de una imagen: rojo, verde y azul hacen de ancho, fondo y alto, y los colores parecidos acaban en el mismo cubo.',
		'Escáneres y robots: el espacio vacío se guarda en cubos grandes y solo se detalla lo que hay cerca de los objetos.'
	],
	evitar: [
		'Si todo está en un plano: con cuatro partes en vez de ocho basta, y sobran menos huecos.',
		'Si los puntos llenan el espacio por igual: una cuadrícula fija es más sencilla y más rápida.',
		'Si las cosas se mueven sin parar: cada movimiento obliga a quitar e insertar.'
	],
	errores: [
		'Cambiar el orden de los octantes entre una operación y otra. Insertar y buscar tienen que numerarlos igual.',
		'Creer que dos vecinos siempre quedan juntos en el árbol. Si el corte pasa entre ellos, se separan en la primera división.',
		'Dar por encontrado el punto al llegar a su cubo. Puede que ahí haya otro: faltan por comparar las tres coordenadas.',
		'Olvidar los puntos repetidos. Por mucho que se parta, dos puntos en el mismo sitio no se separan.',
		'No deshacer las divisiones al eliminar. Cada una que sobra son ocho cubos ocupando memoria.'
	]
};
