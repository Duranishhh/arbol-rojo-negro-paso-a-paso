const ESTABLE = 'A una ordenación que respeta el orden de llegada de los iguales se la llama estable.';
const ADELANTA = { t: 'Dentro de la cubeta {rango} le toca a {valor}. ¿Qué hace?', opciones: ['Adelanta a alguno', 'Se queda donde está'] };
const QUE_CUBETA = { t: 'Miramos las {cifra} y toca {valor}. ¿A qué cubeta va?' };

export default {
	'cargar': { t: 'Estos son los valores: {valores}.' },
	'trivial': { t: 'Solo está {valor}. Un valor solo ya está ordenado, así que no hay nada que hacer.' },
	'terminado': { t: 'Ya está todo ordenado. Prueba con otros valores.' },
	'repetidos.letras': {
		t: 'Los repetidos llevan una letra según van llegando, para no confundirlos: {primero} está antes que {segundo}.',
		porque: 'Valen lo mismo, pero puede importar quién iba antes: si unas fichas ya estaban por fecha y las ordenas por precio, querrás que las del mismo precio sigan por fecha.'
	},
	'repetidos.conservan': {
		t: 'Los repetidos siguen en el orden en que llegaron: {repetidos}. Nadie ha adelantado a un igual.',
		porque: ESTABLE
	},
	'repetidos.alReves': {
		t: 'Está bien ordenado, pero {delante} ha acabado delante de {detras}, que había llegado antes.',
		porque: `El primero en colocarse se queda con el primer sitio de su valor. Al recorrer la entrada desde el final, ese es el último que llegó. ${ESTABLE} Con este recorrido, deja de serlo.`
	},

	'generar.azar': { t: 'Ocho valores al azar, todos entre 0 y 7: {valores}.' },
	'generar.repetidos': { t: 'Pocos valores distintos y muchas repeticiones: {valores}.' },
	'generar.ancho': { t: 'Pocos valores, pero uno mucho mayor que los demás: {valores}. A ver qué pasa con las cuentas.' },
	'generar.dos': { t: 'Ocho números de dos cifras: {valores}.' },
	'generar.tres': { t: 'Seis números de tres cifras: {valores}.' },
	'generar.mezcla': { t: 'Números de una, dos y tres cifras: {valores}.' },
	'generar.repartidos': { t: 'Ocho valores sueltos entre 0 y 99: {valores}.' },
	'generar.juntos': { t: 'Todos muy parecidos: {valores}. Van a caer en la misma cubeta.' },

	// ---- Conteo -----------------------------------------------------------------

	'contar.prepara': {
		t: 'El mayor es {mayor}. Preparamos una cuenta para cada valor posible, del 0 al {mayor}, y todas empiezan en cero.',
		porque: 'Para saber cuál es el mayor hay que mirarlos todos una vez. A partir de aquí, ningún valor se compara con otro: solo se cuenta.'
	},
	'contar.preparaUna': {
		t: 'El mayor es 0, así que todos valen 0. Basta con una sola cuenta, que empieza en cero.', caso: 'Todos cero'
	},
	'contar.uno': {
		t: 'Pasa {valor}: la cuenta del {v} sube a {cuenta}.',
		porque: 'El propio valor dice qué cuenta le toca. No hay que buscar ni comparar nada.'
	},

	'sitios.empieza': {
		t: 'Ya están contados. La salida será otro arreglo igual de largo, y con las cuentas se calcula en qué posición empieza cada valor.',
		porque: 'Todavía no se mueve nadie: primero se reparten los sitios. El corchete de debajo irá diciendo qué trozo le toca a cada valor.'
	},
	'sitios.primero': { t: 'No hay ninguno menor que {v}: el primer sitio para un {v} es la posición 0.' },
	'sitios.hay': {
		t: 'Hay {antes} {antes|valor menor|valores menores} que {v}, y {antes|va|van} delante: el primer sitio para un {v} es la posición {antes}.',
		porque: 'No hace falta volver a contar a los menores: se toma la posición donde empezaba el valor anterior y se le suma cuántos hay de él.',
		pregunta: { t: 'En la salida, ¿cuál será el primer sitio para un {v}?' }
	},
	'sitios.nadie': { t: 'Del {desde} no hay ninguno. Se calcula su sitio igualmente, {ocupadas}, pero no lo va a usar nadie.' },
	'sitios.nadieVarios': {
		t: 'Del {desde} al {hasta} no hay ninguno. Se calculan sus sitios igualmente, pero no los va a usar nadie.', caso: 'Trabajo de más',
		porque: 'El conteo recorre todas las cuentas, también las que están a cero. Si entre los valores hay grandes saltos, casi todo el trabajo se va en columnas vacías.'
	},

	'colocar.delante': {
		t: 'Se recorre otra vez la entrada, desde el principio. Llega {valor}: el próximo sitio para un {v} es la posición {sitio}.',
		porque: 'Empezar por el principio no es un capricho. Así, si hay varios iguales, el que llegó antes se coloca antes.'
	},
	'colocar.atras': {
		t: 'Se recorre otra vez la entrada, pero desde el final. Llega {valor}: el próximo sitio para un {v} es la posición {sitio}.',
		porque: 'También van a salir ordenados. Fíjate en lo que les pasa a los repetidos.'
	},
	'colocar.pone': {
		t: '{valor} pasa a la posición {sitio}. El próximo {v} irá justo detrás, en la {proximo}.',
		pregunta: { t: 'Toca colocar {valor}. ¿En qué posición de la salida cae?' }
	},
	'colocar.completa': {
		t: '{valor} pasa a la posición {sitio}. Ya no quedan más {v} por colocar.',
		pregunta: { t: 'Toca colocar {valor}. ¿En qué posición de la salida cae?' }
	},
	'conteo.fin': {
		t: 'La salida está ordenada, y para colocar los valores no se ha comparado ninguno con otro.',
		porque: 'Valores recorridos: {n}. Cuentas recorridas: {cuentas}. Si el mayor fuera un millón, haría falta más de un millón de cuentas aunque solo hubiera tres valores.'
	},

	// ---- Radix ------------------------------------------------------------------

	'radix.empieza': {
		t: 'El mayor es {mayor}, de {cifras}. Habrá una pasada por cada cifra, empezando por la última.',
		porque: 'Empezar por la cifra que menos pesa parece raro. Pero así la que más pesa, la primera, se mira al final y tiene la última palabra.'
	},
	'radix.empiezaUna': { t: 'El mayor es {mayor}, de una sola cifra: bastará con una pasada.', caso: 'Una cifra' },
	'pasada.primera': { t: 'Primera pasada: de cada número miramos solo las {cifra}. Hay diez cubetas, una para cada cifra del 0 al 9.' },
	'pasada.otra': { t: 'Otra pasada: ahora miramos las {cifra}. Los números se recorren en el orden que dejó la pasada anterior.' },
	'reparte.vacia': { t: '{valor} tiene un {c} en las {cifra}: va a la cubeta {c}.', pregunta: QUE_CUBETA },
	'reparte.detras': {
		t: '{valor} también tiene un {c} en las {cifra}: va a la cubeta {c}, detrás de {anterior}.', caso: 'Misma cifra',
		porque: 'En cada cubeta se guarda el orden de llegada. Si alguien se colara, se perdería lo que arreglaron las pasadas anteriores.'
	},
	'reparte.sinCifra': { t: '{valor} es corto y no tiene {cifra}: es como si llevara un 0 delante, y va a la cubeta 0.', caso: 'Número corto', pregunta: QUE_CUBETA },
	'recoge': {
		t: 'Se vacían las cubetas en orden, de la 0 a la 9. En cada una sale primero el que entró primero.',
		pregunta: { t: 'Se vacían las cubetas. De la cubeta {c}, ¿quién sale antes, {a} o {b}?' }
	},
	'pasada.queda': {
		t: 'Fíjate solo en {vistas}: ya van de menor a mayor. Son {restos}.',
		porque: 'La siguiente pasada no lo va a estropear: si dos números empatan en la cifra nueva, se quedan en el orden que tienen ahora.'
	},
	'radix.fin': {
		t: 'No quedan cifras por mirar: el arreglo está ordenado, y para repartir los números no se ha comparado ninguno con otro.',
		porque: 'El trabajo no depende de lo revueltos que lleguen, sino de cuántos números hay y de cuántas cifras tienen. Aquí eran {n} números, de {cifras} como mucho.'
	},

	// ---- Cubetas ----------------------------------------------------------------

	'reparto.empieza': {
		t: 'Los valores pueden ir del 0 al {ultimo}. Hay {cuantas} cubetas, y cada una se queda con un tramo de {ancho} valores seguidos.'
	},
	'reparto.cae': {
		t: '{valor} está entre {desde} y {hasta}: va a esa cubeta.',
		porque: 'No se prueba cubeta por cubeta, se calcula: se divide {v} entre {ancho} y se quitan los decimales. Sale {c}, y contando desde cero esa es la cubeta.',
		pregunta: { t: 'Toca {valor}. ¿A qué cubeta va?' }
	},
	'reparto.borde': {
		t: '{valor} es justo el primero de su tramo: va a la cubeta {rango}, no a la {anterior}.', caso: 'En el borde',
		porque: 'Cada valor tiene una sola cubeta posible. Por eso un tramo acaba justo antes de que empiece el siguiente.',
		pregunta: { t: 'Toca {valor}. ¿A qué cubeta va?' }
	},
	'dentro.empieza': {
		t: 'Falta ordenar cada cubeta por dentro. Las que tienen un solo valor, o ninguno, ya están listas.',
		porque: 'Aquí sí hay que comparar, pero cada valor solo con sus compañeros de cubeta. Como suelen ser pocos, basta con una ordenación sencilla: la inserción.'
	},
	'dentro.nadie': {
		t: 'Ninguna cubeta tiene más de un valor: no hay nada que ordenar por dentro.', caso: 'Reparto perfecto',
		porque: 'Es el mejor caso posible. Pasa cuando los valores están bien separados y hay cubetas de sobra.'
	},
	'dentro.pasa': { t: 'En la cubeta {rango}, {valor} es menor que {adelantados}: se pone delante.', pregunta: ADELANTA },
	'dentro.queda': { t: 'En la cubeta {rango}, {valor} no es menor que {anterior}: se queda detrás.', pregunta: ADELANTA },
	'dentro.igual': {
		t: 'En la cubeta {rango}, {valor} vale lo mismo que {anterior}, que llegó antes: se queda detrás.', caso: 'Iguales', pregunta: ADELANTA
	},
	'juntar': {
		t: 'Se vacían las cubetas de izquierda a derecha y el arreglo queda ordenado.',
		porque: 'Todo lo que hay en una cubeta es menor que cualquier valor de la siguiente. Por eso basta con ponerlas una detrás de otra.'
	},
	'cubetas.fin': {
		t: 'Comparaciones hechas: {comparaciones}. Con la inserción sola, sin cubetas, habrían sido {sinCubetas}.',
		porque: 'La ventaja depende del reparto. Si todos caen en la misma cubeta, no se ahorra nada.'
	}
};
