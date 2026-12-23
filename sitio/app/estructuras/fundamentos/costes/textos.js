const CUANTAS = 'Con {antes} datos hicieron falta estas miradas: {a}. ¿Cuántas harán falta con {n}?';
const LLEGAN = 'Llegan otros tantos datos: de {antes} pasamos a {n}. Repetimos el mismo trabajo y volvemos a contar.';

export default {
	'probar': { t: 'Ponemos {n} datos. Cada vez que haya que mirar uno, contaremos una mirada.' },
	'barra': { t: 'Trabajo terminado. Miradas con {n} datos: {miradas}. Lo apuntamos en su barra.' },
	'escala': {
		t: 'Han salido {miradas} miradas y una barra tan alta no cabe. Encogemos todo el gráfico por igual para hacerle sitio.',
		porque: 'Las barras que ya estaban siguen valiendo lo mismo: fíjate en sus números. Solo cambia el tamaño al que las dibujamos.'
	},
	'doblar.primera': { t: 'Llegan otros tantos datos: de {antes} pasamos a {n}. Hacemos el trabajo y contamos las miradas.' },
	'vaciar': { t: 'Borramos las barras y volvemos a empezar con {n} datos.' },

	// ---- Constante --------------------------------------------------------------
	'constante.empieza': {
		t: 'Queremos el dato de la posición {posicion}. Las casillas son iguales y van seguidas, así que basta una cuenta para saber dónde está.'
	},
	'constante.lee': { t: 'Vamos directos a la posición {posicion} y leemos {dato}. Una sola mirada: por las demás ni hemos pasado.' },
	'doblar.constante': {
		t: LLEGAN,
		porque: 'La cuenta que dice dónde está una posición es igual de corta para la 3 que para la 30. Los datos que se añaden no estorban.',
		pregunta: { t: CUANTAS }
	},
	'compara.constante': {
		t: 'Con {antes} datos, {a} mirada; con {n}, también {b}. Hay el doble de datos y las dos barras miden lo mismo.',
		porque: 'A esto se le llama coste constante. No quiere decir que sea gratis, sino que no depende de cuántos datos haya.'
	},
	'tope.constante': {
		t: 'En el dibujo ya no caben {n} datos, pero se sabe lo que pasaría. Miradas: {miradas}, las de siempre.',
		porque: 'La cuenta que dice dónde está una posición no se alarga por mucho que haya.',
		pregunta: { t: CUANTAS }
	},

	// ---- Logarítmico --------------------------------------------------------------
	'logaritmico.empieza': {
		t: 'Los datos están ordenados. Buscamos {buscado}, el último: es el que más cuesta encontrar.',
		porque: 'Para comparar se usa siempre el peor caso. Es una promesa: nunca costará más que eso.'
	},
	'logaritmico.mira': {
		t: 'De {posibles} que pueden ser, miramos el de en medio: {medio}. Es menor que {buscado}: fuera ese y todos los de antes. Quedan por mirar: {quedan}.',
		porque: 'Como están ordenados, los que hay antes de {medio} son todavía menores: se descartan sin mirarlos. Si son pares, «el de en medio» es el último de la primera mitad.'
	},
	'logaritmico.encuentra': { t: 'Solo queda uno, y es {buscado}. Han bastado {miradas} miradas. {sinMirar|Se ha descartado|Se han descartado} sin mirar {sinMirar} {sinMirar|dato|datos}.' },
	'doblar.logaritmico': {
		t: 'Llegan otros tantos datos y cada uno se coloca en su sitio, por orden: de {antes} pasamos a {n}. Repetimos el trabajo y volvemos a contar.',
		porque: 'La primera mirada descarta la mitad de los {n} y deja {antes}: justo los que había antes. Desde ahí, el camino es el mismo.',
		pregunta: { t: CUANTAS }
	},
	'compara.logaritmico': {
		t: 'De {a} miradas a {b}: solo una más, y eso que hay el doble de datos.',
		porque: 'A esto se le llama coste logarítmico. Cada mirada deja la mitad, así que doblar los datos se arregla con una mirada más.'
	},
	'tope.logaritmico': {
		t: 'En el dibujo ya no caben {n} datos, pero se sabe lo que pasaría. Miradas: {miradas}, una más.',
		porque: 'La primera mirada descarta la mitad de los {n} y deja {antes}. Desde ahí, el camino es el de antes.',
		pregunta: { t: CUANTAS }
	},

	// ---- Lineal ---------------------------------------------------------------------
	'lineal.empieza': {
		t: 'Los datos no siguen ningún orden. Buscamos {buscado}, que está el último: es el peor caso.',
		porque: 'Para comparar se usa siempre el peor caso. Es una promesa: nunca costará más que eso.'
	},
	'lineal.primera': {
		t: 'Hay que ir uno a uno desde el principio. El primero es {dato}: no es {buscado}.',
		porque: 'Sin orden, mirar uno no dice nada de los demás. No se puede descartar a nadie sin verlo.'
	},
	'lineal.tanda': { t: 'Miramos otros {cuantas}, uno a uno, y ninguno es {buscado}. Van {miradas} miradas de {n}.' },
	'lineal.ultima': { t: 'El último sí es {buscado}. Ha habido que mirar los {n}.' },
	'doblar.lineal': {
		t: LLEGAN,
		porque: 'Cada dato que se añade es uno más por el que hay que pasar. Si llega el doble, hay que mirar el doble.',
		pregunta: { t: CUANTAS }
	},
	'compara.lineal': {
		t: 'De {a} miradas a {b}: el doble. Los datos y el trabajo crecen a la par.',
		porque: 'A esto se le llama coste lineal. La barra de las miradas mide siempre lo mismo que la de los datos.'
	},
	'tope.lineal': {
		t: 'En el dibujo ya no caben {n} datos, pero se sabe lo que pasaría. Miradas: {miradas}, el doble.',
		porque: 'Cada dato que se añade es uno más por el que hay que pasar.',
		pregunta: { t: CUANTAS }
	},

	// ---- Cuadrático --------------------------------------------------------------------
	'cuadratico.empieza': {
		t: 'Queremos saber qué puesto le toca a cada dato, de menor a mayor. Para eso, cada uno se compara con los {n}.',
		porque: 'En el dibujo, cada fila es una pasada: un dato frente a todos los demás, y también frente a sí mismo, que no molesta.'
	},
	'cuadratico.pasada': { t: 'Pasada de {dato}: miramos los {n}. Menores que él hay {menores}, así que le toca el puesto {puesto}.' },
	'cuadratico.tanda': { t: 'Otras {cuantas} pasadas, todas igual de largas. Van {miradas} miradas.' },
	'doblar.cuadratico': {
		t: LLEGAN,
		porque: 'Hay el doble de pasadas y, además, cada pasada es el doble de larga. El doble del doble son cuatro veces más.',
		pregunta: { t: CUANTAS }
	},
	'compara.cuadratico': {
		t: 'De {a} miradas a {b}: cuatro veces más. En el cuadrado de ahora cabe cuatro veces el de {antes} datos.',
		porque: 'A esto se le llama coste cuadrático. Hay el doble de pasadas y cada una es el doble de larga.'
	},
	'tope.cuadratico': {
		t: 'En el dibujo ya no caben {n} datos, pero se sabe lo que pasaría. Miradas: {miradas}, cuatro veces más.',
		porque: 'Habría el doble de pasadas y cada una sería el doble de larga.',
		pregunta: { t: CUANTAS }
	},

	// ---- Con suerte ----------------------------------------------------------------------
	'suerte.primero': { t: 'Ahora buscamos {dato}, que resulta ser el primero. Una mirada y ya está.', caso: 'El mejor caso' },
	'suerte.medio': {
		t: 'Ahora buscamos {dato}, que resulta ser el de en medio, el primero que se mira. Una mirada y ya está.', caso: 'El mejor caso',
		porque: 'Con un número par de datos no hay ninguno justo en el centro: se toma el último de la primera mitad.'
	},
	'suerte.nada': {
		t: 'No lo apuntamos en las barras: con suerte, casi cualquier forma de buscar parece buena.', caso: 'El mejor caso',
		porque: 'El mejor caso no dice nada del método, solo de la suerte. Para elegir se compara lo que cuesta cuando todo va mal.'
	},

	// ---- De diez a mil ----------------------------------------------------------------------
	'mil.diez': { t: 'Con 10 datos, las cuatro tareas acaban enseguida. Miradas para {tarea}, en el peor caso: {miradas}.' },
	'mil.constante': {
		t: 'Con 1000 datos, leer una posición sigue costando una sola mirada. Cien veces más datos y el mismo trabajo.',
		pregunta: { t: 'Miradas con 10 datos, en el peor caso: {diez}. ¿Y con 1000?', opciones: ['1', '10', '1000', 'Un millón'] }
	},
	'mil.logaritmico': {
		t: 'Con 1000 datos, buscar por mitades cuesta solo 10 miradas: cada una descarta la mitad de lo que queda.',
		porque: 'De 1000 quedan como mucho 500, luego 250, 125, 62, 31, 15, 7, 3 y 1. Son 10 miradas.',
		pregunta: { t: 'Miradas con 10 datos, en el peor caso: {diez}. ¿Y con 1000?', opciones: ['1', '10', '1000', 'Un millón'] }
	},
	'mil.lineal': {
		t: 'Con 1000 datos, buscar uno a uno cuesta 1000 miradas. Cien veces más datos, cien veces más trabajo.',
		pregunta: { t: 'Miradas con 10 datos, en el peor caso: {diez}. ¿Y con 1000?', opciones: ['1', '10', '1000', 'Un millón'] }
	},
	'mil.cuadratico': {
		t: 'Con 1000 datos, comparar todos con todos cuesta un millón de miradas: mil pasadas de mil. Cien veces más datos, diez mil veces más trabajo.',
		pregunta: { t: 'Miradas con 10 datos, en el peor caso: {diez}. ¿Y con 1000?', opciones: ['1', '10', '1000', 'Un millón'] }
	},
	'mil.tiempo': {
		t: 'Si cada mirada tardara una milésima de segundo, con 1000 datos se tardaría {tiempo} en {tarea}. Compáralo con las otras tres tareas.',
		porque: 'Un ordenador más rápido acorta los cuatro tiempos en la misma proporción. Lo que cambia de verdad cuánto se tarda es cómo crece el trabajo.'
	}
};
