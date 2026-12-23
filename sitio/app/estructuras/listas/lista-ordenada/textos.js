const SITIO = { t: 'Toca comparar {valor} con {actual}. ¿Qué haremos después?', opciones: ['Seguir adelante', 'Parar: va justo delante'] };
const SITIO_IGUAL = { t: 'Toca comparar {valor} con {actual}: son iguales, y los repetidos se guardan por orden de llegada. ¿Qué haremos después?', opciones: SITIO.opciones };
const BUSCAR = { t: 'Buscamos {valor} y toca mirar {actual}. ¿Qué haremos después?', opciones: ['Seguir adelante', 'Parar: es este', 'Parar: ya no puede estar'] };
const MEZCLA = { t: 'Los primeros que quedan son {a} y {b}. ¿Cuál pasa a la mezcla?', opciones: ['{a}, de la lista A', '{b}, de la lista B'] };
const EMPATE = { t: 'Los primeros que quedan son {a} y {b}, iguales, y los de la lista A llegaron antes. ¿Cuál pasa a la mezcla?', opciones: MEZCLA.opciones };
const TERMINO = { t: 'Toca comparar {valor} con {actual}. ¿Qué haremos después?', opciones: ['Seguir adelante', 'Sumar los coeficientes', 'Parar: va justo delante'] };
const COEFICIENTE = { t: 'Buscamos el término con {busca} y toca mirar el de {actual}. ¿Qué haremos después?', opciones: ['Seguir adelante', 'Parar: es este', 'Parar: ya no puede estar'] };
const TERMINOS = { t: 'Los primeros que quedan son {p} y {q}. ¿Qué toca?', opciones: ['Pasa {p}', 'Pasa {q}', 'Se suman'] };
const FUNDIR = { t: 'La cuenta es {suma}. ¿Qué pasa a la suma?', opciones: ['Un término con el resultado', 'Nada'] };

export default {
	'vacia': { t: 'La lista está vacía: la cabeza es nula y no hay ningún nodo.' },
	'vaciar': { t: 'La cabeza pasa a ser nula. Ya no se puede llegar a ningún nodo y se libera toda la memoria.' },
	'lleno': { t: 'El dibujo admite {maximo} nodos. En memoria cabrían más, pero aquí hay que quitar alguno.' },

	// Entrar en su sitio
	'insertar.nuevo': { t: 'Se reserva un nodo para {valor}. Para encontrar su sitio se empieza por la cabeza.' },
	'insertar.sigue': {
		t: '{actual} es menor que {valor}: el sitio está más adelante. Avanzamos.', pregunta: SITIO,
		porque: 'Avanzan dos punteros: el nodo actual y el anterior. Al parar, el sitio estará justo entre los dos.'
	},
	'insertar.igual': {
		t: '{actual} es igual que {valor}. También lo pasamos: los iguales quedan por orden de llegada.', pregunta: SITIO_IGUAL,
		porque: 'Hay que decidir qué se hace con los repetidos y mantenerlo siempre. Aquí el nuevo se pone detrás. Otras listas lo ponen delante o lo rechazan.'
	},
	'insertar.para': {
		t: '{actual} es mayor que {valor}: hemos llegado. {valor} va justo delante de {actual}.', pregunta: SITIO,
		porque: 'Antes de {actual} no hay ninguno mayor que {valor}, y detrás no hay ninguno menor que {actual}. No hace falta mirar más.'
	},
	'insertar.seAcaba': { t: 'Después de {ultimo} ya no queda nadie. Ninguno es mayor que {valor}, así que va al final.' },
	'insertar.suSiguiente': {
		t: 'El siguiente de {valor} pasa a ser {b}. A {valor} todavía no se llega desde la cabeza.',
		porque: 'Primero se enlaza el nodo nuevo, al que aún no señala nadie. Si se empezara por el otro enlace, se perdería el camino hasta {b}.'
	},
	'insertar.enMedio': { t: 'El siguiente de {a} pasa a ser {valor}, que ya está en su sitio, entre {a} y {b}.', caso: 'En medio' },
	'insertar.alInicio': {
		t: 'Delante no hay nadie, así que la cabeza pasa a señalar a {valor}.', caso: 'Al inicio',
		porque: 'Es el caso que más se olvida: no hay nodo anterior que cambiar, sino el puntero por el que se entra a la lista.'
	},
	'insertar.alFinal': { t: 'El siguiente de {a} pasa a ser {valor}, y el de {valor} se queda nulo.', caso: 'Al final' },
	'insertar.unico': { t: 'No hay con quién comparar: la cabeza señala a {valor} y ya está.', caso: 'Lista vacía' },

	// Buscar
	'buscar.menor': { t: '{actual} es menor que {valor}: si está, será más adelante.', pregunta: BUSCAR },
	'buscar.igual': { t: '{actual} es el que buscamos.', pregunta: BUSCAR },
	'buscar.mayor': {
		t: '{actual} ya es mayor que {valor}, así que más adelante no puede estar. Paramos aquí: {valor} no está.', pregunta: BUSCAR,
		porque: 'En una lista sin ordenar habría que mirarlos todos para estar seguros. Aquí basta con llegar al primero que se pasa.'
	},
	'buscar.fin': { t: 'Después de {ultimo} no queda nadie, y todos eran menores: {valor} no está.' },
	'buscar.si': {
		t: '{valor} está en la lista. Comparaciones hechas: {pasos}.',
		porque: 'Aunque esté en orden, no se puede ir directamente a la mitad como en un arreglo: para llegar a un nodo hay que pasar por los de antes.'
	},

	// Quitar
	'eliminar.salta': { t: 'El siguiente de {a} salta por encima de {nodo} y pasa a ser {b}.' },
	'eliminar.primero': { t: '{nodo} es el primero: la cabeza pasa a señalar a {b}.', caso: 'El primero' },
	'eliminar.unico': { t: '{nodo} era el único: la cabeza pasa a ser nula.', caso: 'El único' },
	'eliminar.fin': {
		t: 'Se libera la memoria de {nodo}. Nodos que quedan: {tamano}.',
		porque: 'Quitar un nodo no puede desordenar la lista: los que quedan siguen en el mismo orden que tenían.'
	},

	'repetidos.nada': { t: 'Con menos de dos nodos no puede haber repetidos.' },
	'repetidos.distintos': { t: '{actual} y {sig} son distintos: avanzamos.' },
	'repetidos.salta': { t: 'El {sig} que viene detrás repite valor: el siguiente de {actual} lo salta y pasa a ser {b}.' },
	'repetidos.fin': {
		t: 'Con una sola pasada, la lista queda así: {valores}. Repetidos quitados: {quitados}.',
		porque: 'Al estar en orden, los iguales van siempre juntos y basta con mirar al de al lado. Sin orden habría que comparar cada uno con todos los demás.'
	},

	// Mezclar
	'mezclar.noCabe': { t: 'Juntas pasarían de {maximo} nodos, que es lo que admite el dibujo. Huecos libres: {quedan}.' },
	'mezclar.dos': {
		t: 'Llega otra lista ordenada, la B: {b}. En cada una se señala el primero que queda por pasar.',
		porque: 'El menor de todos solo puede ser uno de esos dos, porque cada lista ya está en orden. Por eso basta con comparar los primeros.'
	},
	'mezclar.vacia': { t: 'Llega otra lista ordenada, la B: {b}. La lista A está vacía, así que no hay nada que comparar.' },
	'mezclar.menor': { t: 'Entre {a} y {b}, el menor es {elegido}: se engancha al final de la mezcla.', pregunta: MEZCLA },
	'mezclar.empate': { t: '{a} y {b} son iguales. Pasa el de la lista A, que estaba antes.', pregunta: EMPATE },
	'mezclar.resto': {
		t: 'En la lista {otra} ya no queda nadie. Lo que falta de la {cual}, desde {primero}, entra de una vez.',
		porque: 'Ese resto ya está en orden y sus nodos ya están enlazados. Un solo enlace los trae a todos, sin comparar más.'
	},
	'mezclar.fin': {
		t: 'Una sola lista ordenada: {valores}. Comparaciones: {pasos}.',
		porque: 'Al mezclar no se crea ni se copia ningún nodo: son los mismos, enlazados de otra manera. Esta mezcla es el corazón de la ordenación por mezcla.'
	},

	// Polinomio: añadir y consultar
	'agregar.nada': { t: 'Un término con coeficiente 0 no suma nada: el polinomio se queda como estaba.' },
	'agregar.sigue': { t: 'El término {actual} tiene exponente {suyo}, mayor que el de {valor}: el sitio está más adelante.', pregunta: TERMINO },
	'agregar.igual': {
		t: 'Ya hay un término con {potencia}: {actual}. No hace falta otro nodo, basta con sumar los coeficientes.', pregunta: TERMINO, caso: 'Mismo exponente',
		porque: 'Se suma como con las frutas: 2 manzanas más 3 manzanas son 5 manzanas. La parte de la equis no cambia.'
	},
	'agregar.para': {
		t: 'El término {actual} tiene exponente {suyo}, menor que el de {valor}: el nuevo va justo delante.', pregunta: TERMINO,
		porque: 'Van de mayor a menor exponente. Una equis sola es x¹, y un número suelto es el término con x⁰, porque x⁰ vale 1.'
	},
	'agregar.seAcaba': { t: 'No quedan términos: {valor} es el de menor exponente y va al final.' },
	'agregar.junta': { t: '{suma}. El término pasa a ser {termino}, y el nodo nuevo se libera porque ya no hace falta.', caso: 'Mismo exponente' },
	'agregar.cero': {
		t: '{suma}. Un término con coeficiente 0 no puede quedarse: hay que quitar el nodo de {potencia}.', caso: 'Se anula',
		porque: 'Solo se guardan los términos que existen. Si se dejaran los ceros, dos polinomios iguales podrían tener listas distintas.'
	},
	'consultar.vacio': { t: 'La lista está vacía: el polinomio vale 0 y el coeficiente de {busca} también es 0.' },
	'consultar.sigue': { t: 'Este es el término con {actual}: el de {busca}, si está, va más adelante.', pregunta: COEFICIENTE },
	'consultar.esta': { t: 'Aquí está el término con {busca}: su coeficiente es {coeficiente}.', pregunta: COEFICIENTE },
	'consultar.falta': {
		t: 'Ya vamos por {actual}, un exponente menor: no hay término con {busca}. Su coeficiente es 0.', pregunta: COEFICIENTE,
		porque: 'Que falte un nodo también dice algo: esa potencia no aparece en el polinomio, que es lo mismo que tenerla multiplicada por 0.'
	},
	'consultar.fin': { t: 'No quedan términos y ninguno tiene {busca}: su coeficiente es 0.' },

	// Polinomio: sumar
	'sumar.nada': { t: 'El otro polinomio es 0: sumarlo no cambia nada.' },
	'sumar.dos': {
		t: 'A nuestro polinomio, P, le vamos a sumar Q, que es {q}. En cada uno se señala el primer término que queda por pasar.',
		porque: 'Los dos van de mayor a menor exponente. El siguiente término de la suma solo puede salir de uno de esos dos.'
	},
	'sumar.vacia': { t: 'Vamos a sumar Q, que es {q}. Nuestro polinomio, P, está vacío, así que no hay nada que comparar.' },
	'sumar.mayor': { t: 'Entre {p} y {q}, el de mayor exponente es {elegido}: pasa a la suma tal cual.', pregunta: TERMINOS },
	'sumar.iguales': {
		t: 'Los términos {p} y {q} tienen el mismo exponente, el de {potencia}: hay que sumar sus coeficientes.', pregunta: TERMINOS, caso: 'Mismo exponente',
		porque: 'Solo se pueden juntar los que llevan la misma potencia. Un número suelto también es un término: el de x⁰, que vale 1.'
	},
	'sumar.junta': { t: '{suma}: a la suma pasa {termino}. El otro nodo ya no hace falta y se libera.', pregunta: FUNDIR, caso: 'Mismo exponente' },
	'sumar.anula': {
		t: '{suma}: el término con {potencia} desaparece. Los dos nodos se liberan.', pregunta: FUNDIR, caso: 'Se anulan',
		porque: 'Un polinomio no guarda términos que valen 0. Olvidar este caso es el error más típico al sumar.'
	},
	'sumar.resto': {
		t: 'A {otra} no le quedan términos. Lo que queda de {cual}, desde {primero}, entra de una vez.',
		porque: 'Ya no puede haber exponentes iguales, y el resto está en orden y enlazado: un solo enlace lo trae entero.'
	},
	'sumar.fin': { t: 'La suma es {suma}.' },
	'sumar.vacio': { t: 'Todos los términos se han anulado: la suma es {suma} y la lista queda vacía.' }
};
