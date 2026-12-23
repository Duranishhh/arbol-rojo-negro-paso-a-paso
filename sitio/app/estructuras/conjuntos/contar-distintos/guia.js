export default {
	idea: 'Calcula cuántos valores diferentes han pasado sin guardar ninguno. Le basta con recordar lo más raro que ha visto.',
	analogia: 'Alguien te dice que ha estado tirando una moneda y que su mejor racha son diez cruces seguidas. No sabes cuántas veces la ha tirado, pero seguro que no han sido cinco: algo tan raro pide unos mil intentos.',
	partes: [
		['Función hash', 'Convierte cada valor en una tira de ceros y unos, siempre la misma para el mismo valor.'],
		['Registros', 'Unas pocas casillas. Los primeros bits de cada valor deciden cuál le toca.'],
		['Posición del primer 1', 'Se busca en los bits que sobran. Cuanto más lejos, más raro es.'],
		['Récord', 'Lo único que guarda cada registro: la posición más lejana que le ha llegado.'],
		['Media armónica', 'Combina las opiniones de todos los registros sin dejarse arrastrar por el que tuvo un golpe de suerte.']
	],
	costes: [
		{ operacion: 'Añadir', medio: '1', peor: '1', porque: 'Una función hash y una comparación, lleguen los que lleguen.' },
		{ operacion: 'Estimar', medio: 'n', peor: 'n', porque: 'Aquí n es el número de registros, no el de valores: hay que leerlos todos.' },
		{ operacion: 'Juntar dos', medio: 'n', peor: 'n', porque: 'También n es el número de registros.' }
	],
	memoria: 'unos pocos bits por registro. Con 16.384 registros ocupa unos 12 kB, cuenta miles de millones de valores y suele desviarse menos de un 1 por ciento.',
	usos: [
		'Las páginas web, para saber cuántas personas distintas han entrado sin guardar la lista.',
		'Las bases de datos: un recuento aproximado de valores distintos es muchísimo más rápido que el exacto.',
		'Los buscadores y las redes, para contar cuántas búsquedas o direcciones diferentes se ven en un día.'
	],
	evitar: [
		'Si hay pocos valores: guardarlos en un conjunto da la respuesta exacta.',
		'Si hace falta preguntar si un valor concreto ha pasado, o borrarlo: aquí no queda rastro de ninguno.',
		'Si interesa cuántos valores comparten dos grupos. Juntar sale bien, pero lo común hay que restarlo y el error se dispara.'
	],
	errores: [
		'Contar los ceros en vez de la posición del primer 1. Es uno más, y así un registro que ha visto algo nunca vale 0.',
		'Hacer la media normal de las opiniones: un solo registro con suerte la echa a perder.',
		'Usar la cuenta de los récords con pocos valores. Mientras queden registros sin estrenar, es mejor fijarse en ellos.',
		'Al juntar dos contadores, sumar los registros. Hay que quedarse con el mayor.',
		'Usar una función hash mala: si los bits no parecen al azar, las rachas no significan nada.'
	]
};
