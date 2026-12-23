export default {
	idea: 'Un árbol de resúmenes: cada hoja resume un bloque de datos y cada padre, a sus dos hijos. La raíz, un solo código, delata cualquier cambio.',
	analogia: 'Como meter cada documento en un sobre con precinto, los sobres de dos en dos en cajas precintadas, y así hasta un único arcón. Si alguien toca un papel, el precinto del arcón ya no es el mismo.',
	partes: [
		['Bloque', 'Un trozo de los datos: parte de un archivo, un pago, una página. El árbol no lo guarda dentro, solo lo resume.'],
		['Resumen', 'Un código corto que se calcula con los datos, también llamado hash. Los mismos datos dan el mismo código, y un cambio mínimo da otro muy distinto. Se escribe con dieciséis cifras posibles: del 0 al 9 y de la a a la f.'],
		['Hoja', 'El resumen de un bloque.'],
		['Padre', 'El resumen de sus dos hijos puestos uno detrás de otro, siempre en el mismo orden.'],
		['Raíz', 'El resumen de arriba, que depende de todos los bloques. Es lo único que hay que guardar en un sitio seguro.'],
		['Prueba de pertenencia', 'Los hermanos que hacen falta para ir de un bloque a la raíz, con el lado en el que va cada uno.']
	],
	costes: [
		{ operacion: 'Construir', medio: 'n', peor: 'n', porque: 'Un resumen por bloque, y uno menos para los padres.' },
		{ operacion: 'Cambiar un bloque', medio: 'log n', peor: 'log n', porque: 'Se rehace, como mucho, un resumen por nivel.' },
		{ operacion: 'Comprobar un bloque', medio: 'log n', peor: 'log n', porque: 'Hace falta, como mucho, un hermano por nivel.' },
		{ operacion: 'Sincronizar dos copias', mejor: '1', medio: 'log n', peor: 'n', porque: 'Si son iguales, basta la raíz. Con un bloque distinto se baja por un camino; si han cambiado casi todos, se recorre el árbol entero.' }
	],
	memoria: 'casi dos resúmenes por bloque. Quien solo quiere comprobar bloques guarda uno: la raíz.',
	usos: [
		'Bitcoin y Ethereum: comprobar que un pago figura en una tanda de cientos o miles sin descargarlos todos.',
		'Git usa la misma idea: cada versión se identifica con un resumen que depende de todos sus archivos.',
		'Bases de datos repartidas, como Cassandra: averiguar qué partes difieren entre dos copias sin enviarlo todo.',
		'Descargas por trozos y sistemas de archivos como ZFS: detectar qué trozo ha llegado o se ha quedado estropeado.',
		'El registro público de los certificados que usan las páginas web seguras.'
	],
	evitar: [
		'Para buscar un dato por su valor: los resúmenes no guardan ningún orden y no dicen por dónde bajar.',
		'Si siempre se leen todos los datos de una vez: un único resumen de todo es más sencillo.'
	],
	errores: [
		'Usar una cuenta fácil de engañar. Los resúmenes de este ejemplo son tan cortos que dos bloques distintos podrían coincidir; en la práctica se usan de 64 cifras, como los de SHA-256.',
		'No distinguir las hojas de los padres al resumir. Alguien podría presentar dos resúmenes juntos como si fueran un bloque. Se evita añadiendo una marca distinta en cada caso, como se hace aquí.',
		'Olvidar en la prueba de qué lado va cada hermano.',
		'Aceptar la raíz de la misma persona que nos da el bloque. Podría haberse inventado las dos cosas.',
		'Juntar consigo mismo al que se queda sin pareja, sin más comprobaciones: una lista y la misma con el final repetido darían la misma raíz.'
	]
};
