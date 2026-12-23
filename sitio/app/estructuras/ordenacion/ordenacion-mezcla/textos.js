const CUAL_PASA = { t: 'Los primeros que quedan en cada tramo son {a} y {b}. ¿Cuál pasa ahora al auxiliar?', opciones: ['{a}', '{b}'] };
const PRIMEROS = 'Un tramo es un trozo seguido del arreglo. Si está en orden, nadie es menor que su primero. Por eso basta con un puntero a cada tramo, sin mirar los demás.';
const OTRA_VUELTA = { t: 'Hemos mezclado de dos en dos los tramos de {antes}, y en total hay {n} valores. ¿Hace falta otra vuelta?', opciones: ['Sí: queda más de un tramo', 'No: ya forman un solo tramo'] };
const LE_TOCA_A_LA_DERECHA = { t: 'La mitad izquierda ya está en orden. A la derecha esperan {todos}. ¿Qué toca?', opciones: ['Ordenar la derecha, partiéndola también', 'Mezclar ya las dos mitades'] };

export default {
	// ---- Los datos ----------------------------------------------------------------

	'cargar': { t: 'Estos son los valores por ordenar: {valores}.' },
	'generar.azar': { t: 'Valores al azar: {valores}.' },
	'generar.casi': { t: 'Casi ordenados: {valores}. Cada uno está en su sitio o justo al lado.' },
	'generar.reves': { t: 'Justo al revés, de mayor a menor: {valores}.' },
	'generar.ordenados': { t: 'Ordenados desde el principio: {valores}. A ver si se ahorra algo de trabajo.' },
	'generar.repetidos': { t: 'Solo hay tres valores distintos, repetidos: {valores}.' },
	'repetidos.letras': {
		t: 'Los repetidos llevan una letra según van llegando, para no confundirlos: {primero} está antes que {segundo}.',
		porque: 'Valen lo mismo, así que las dos formas de ponerlos están bien ordenadas. Pero a veces importa quién iba antes: si unas fichas ya estaban por fecha y las ordenas por precio, querrás que las del mismo precio sigan por fecha.'
	},
	'trivial': { t: 'Solo está {valor}. Un valor suelto ya está en orden, así que no hay nada que hacer.' },
	'terminado': { t: 'Ya está todo ordenado. Prueba con otros datos.' },

	// ---- Partir -------------------------------------------------------------------

	'parte.inicio': {
		t: 'Ordenar {n} valores de golpe es difícil. Los partimos por la mitad y empezamos por la izquierda: {izquierda}. La otra mitad espera.',
		porque: 'Partir no mueve nada: siguen siendo las mismas casillas del arreglo. Las dibujamos más abajo para que se vea por dónde se corta.'
	},
	'parte.sigue': {
		t: 'Siguen siendo varios, así que se parten otra vez. Seguimos con {izquierda}, y dejamos para después {derecha}.',
		porque: 'Es la misma tarea con menos valores: partir, ordenar cada mitad y juntarlas. Cada vez el trozo es más pequeño, hasta que ya no hay nada que ordenar.'
	},
	'parte.pareja': {
		t: '{a} y {b} se separan. Un valor suelto ya está en orden, así que aquí se deja de partir.',
		porque: 'Este es el final de la bajada. Desde aquí solo queda ir juntando trozos que ya están en orden.'
	},
	'parte.otra': {
		t: 'La mitad izquierda ya está en orden. Ahora se parte la derecha: {izquierda} por un lado; {derecha}, por el otro.',
		pregunta: LE_TOCA_A_LA_DERECHA
	},
	'parte.otraPareja': {
		t: 'La mitad izquierda ya está en orden. Ahora le toca a la derecha: {a} y {b} se separan.',
		porque: 'Para mezclar dos mitades, las dos tienen que estar en orden. No se puede empezar con una sola lista.',
		pregunta: LE_TOCA_A_LA_DERECHA
	},
	'pareja.queda': {
		t: 'Juntar dos valores sueltos cuesta una comparación: {a} no es mayor que {b}, así que ya iban bien y suben igual.',
		porque: 'También pasan por el arreglo auxiliar, pero con dos valores no merece la pena verlo despacio.'
	},
	'pareja.cambia': {
		t: 'Juntar dos valores sueltos cuesta una comparación: {b} es menor que {a}, así que {b} sube delante.',
		porque: 'También pasan por el arreglo auxiliar, pero con dos valores no merece la pena verlo despacio.'
	},

	// ---- Mezclar ------------------------------------------------------------------

	'mezcla.empieza': {
		t: 'Toca mezclar {izquierdo} con {derecho}. Cada tramo ya está en orden, así que basta comparar los primeros, {a} y {b}: uno de los dos es el menor de todos.',
		porque: PRIMEROS
	},
	'mezcla.conUno': {
		t: 'A la derecha solo está {b}, y un valor suelto ya está en orden. Toca mezclar {izquierdo} con {b}, empezando por los primeros.',
		porque: PRIMEROS
	},
	'mezcla.elige': {
		t: 'Entre {a} y {b}, el menor es {menor}. Pasa al arreglo auxiliar, y su puntero avanza al siguiente.',
		porque: 'Si lo escribiéramos en el propio arreglo, podríamos tapar un valor que todavía no se ha comparado. Por eso hace falta un segundo arreglo: el auxiliar.',
		pregunta: CUAL_PASA
	},
	'mezcla.agota': { t: 'Entre {a} y {b}, el menor es {menor}. Pasa al arreglo auxiliar, y con él se acaba su tramo.', pregunta: CUAL_PASA },
	'mezcla.igual': {
		t: '{a} y {b} valen lo mismo. Pasa {a}, el de la izquierda, porque iba antes.', caso: 'Empate',
		porque: 'Eligiendo siempre el de la izquierda, ningún valor adelanta a otro igual. A una ordenación que respeta a los iguales se la llama estable.',
		pregunta: CUAL_PASA
	},
	'mezcla.resto': {
		t: 'Un tramo se ha quedado sin nadie. Los que quedan del otro, {resto}, pasan tal como están.', caso: 'Se acaba un tramo',
		porque: 'Ya están en orden entre ellos, y ninguno es menor que los que han pasado. No hace falta ni una comparación más.',
		pregunta: { t: 'Un tramo se ha quedado sin nadie y en el otro quedan {resto}. ¿Qué toca?', opciones: ['Hay que compararlos entre ellos', 'Pasan todos tal como están'] }
	},
	'mezcla.restoUno': { t: 'Un tramo se ha quedado sin nadie. Del otro solo queda {resto}, que pasa el último.', caso: 'Se acaba un tramo' },
	'mezcla.vuelve': {
		t: 'Lo mezclado vuelve del auxiliar a sus casillas: {valores} ya forman un solo tramo en orden.',
		porque: 'Así el auxiliar queda libre para la siguiente mezcla. Con uno tan largo como el arreglo hay para todas.'
	},

	// ---- Por vueltas ----------------------------------------------------------------

	'vuelta.unos': {
		t: 'Un valor suelto ya está en orden. Por eso empezamos con {n} tramos de un solo valor, y los vamos mezclando de dos en dos en el arreglo auxiliar.',
		porque: 'Un tramo es un trozo seguido del arreglo. Aquí no hace falta partir nada: se empieza por los más pequeños. Cada mezcla se escribe en un segundo arreglo, el auxiliar, para no tapar valores que aún hacen falta.'
	},
	'pareja.sigue': { t: '{a} no es mayor que {b}: esta pareja ya iba bien y pasa igual al auxiliar.' },
	'pareja.adelanta': { t: '{b} es menor que {a}: pasan al auxiliar con {b} delante.' },
	'vuelta.suelto': {
		t: 'Al último tramo ({valores}) no le queda pareja. Pasa al auxiliar tal como está.', caso: 'Sin pareja',
		porque: 'Ya está en orden, así que no pierde nada por esperar. Se mezclará en una vuelta posterior, cuando sí le toque pareja.'
	},
	'vuelta.fin': {
		t: 'Se acaba la vuelta y todos vuelven al arreglo, ahora en tramos de {tamano}. Queda más de uno, así que hace falta otra vuelta igual.',
		porque: 'Si no hay valores para llenarlo, el último tramo se queda más corto, y no pasa nada. Muchos programas se ahorran el viaje de vuelta: en la vuelta siguiente leen del auxiliar y escriben en el arreglo.',
		pregunta: OTRA_VUELTA
	},
	'vuelta.ultima': { t: 'Se acaba la vuelta y todos vuelven al arreglo. Ya forman un solo tramo, así que no hacen falta más vueltas.', pregunta: OTRA_VUELTA },

	// ---- El final -------------------------------------------------------------------

	'fin.partiendo': {
		t: 'Todo está ordenado. Comparaciones: {comparaciones}. Movimientos, contando ida y vuelta al auxiliar: {movimientos}.',
		porque: 'Partiendo por la mitad se llega enseguida a valores sueltos. Niveles que ha habido que bajar: {niveles}. En cada uno, cada valor se mezcla una vez como mucho, y con el doble de valores solo haría falta un nivel más.'
	},
	'fin.doblando': {
		t: 'Todo está ordenado. Vueltas: {vueltas}. Comparaciones: {comparaciones}. Movimientos, contando ida y vuelta al auxiliar: {movimientos}.',
		porque: 'Los tramos doblan su largo en cada vuelta, así que hacen falta muy pocas. Con el doble de valores solo haría falta una vuelta más.'
	},
	'repetidos.conservan': {
		t: 'Los repetidos siguen en el orden en que llegaron: {repetidos}. Nadie ha adelantado a un igual.',
		porque: 'Es gracias a los empates: siempre pasa primero el de la izquierda, que es el que iba antes.'
	}
};
