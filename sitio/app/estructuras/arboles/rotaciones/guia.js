export default {
	idea: 'Un giro cambia quién cuelga de quién, pero no el orden: un hijo sube al sitio de su padre y el padre baja al otro lado.',
	analogia: 'Como un móvil colgado del techo: si lo sujetas por la pieza de al lado, unas suben y otras bajan, pero de izquierda a derecha siguen igual.',
	partes: [
		['El que baja', 'El nodo que se gira. Girar hacia la derecha quiere decir que él baja por la derecha.'],
		['El que sube', 'Su hijo del lado contrario. Si no lo tiene, ese giro no se puede hacer.'],
		['Las ramas de fuera', 'La del que sube y la del que baja. Se mueven enteras con ellos: una sube un nivel y la otra baja uno.'],
		['La rama de en medio', 'La que está, en orden, entre los dos. Cambia de padre, pero se queda en el mismo nivel.'],
		['El de arriba', 'Quien señalaba al que baja, sea su padre o la raíz del árbol. Tiene que señalar al que sube.']
	],
	costes: [
		{ operacion: 'Un giro', medio: '1', peor: '1', porque: 'Siempre cambian tres enlaces, aunque las ramas tengan miles de nodos: se mueven enteras, sin entrar en ellas.' },
		{ operacion: 'Un giro doble', medio: '1', peor: '1', porque: 'Son dos giros simples seguidos.' },
		{ operacion: 'Subir un nodo a la raíz', mejor: '1', medio: 'log n', peor: 'n', porque: 'Un giro por cada nivel que haya que subir.' }
	],
	memoria: 'nada extra: solo se cambian enlaces que ya existían.',
	usos: [
		'Son la herramienta con la que se equilibran el AVL, el rojo-negro, el AA y el treap: cada uno decide a su manera cuándo girar.',
		'El árbol biselado gira para acercar a la raíz lo que se acaba de usar.'
	],
	evitar: ['Si los datos están en un disco: cada enlace que cambia es una escritura. Los árboles B se equilibran partiendo y juntando nodos.'],
	errores: [
		'Olvidar el tercer enlace. Si nadie señala al que sube, media rama queda fuera del árbol.',
		'Perder la rama de en medio: hay que recolocarla antes de usar el enlace que la señalaba.',
		'Liarse con los nombres. Aquí, girar hacia la derecha es que el nodo baja por la derecha; algunos libros lo nombran por el hijo que sube.',
		'Creer que girar siempre deja el árbol más bajo. Depende de qué rama sea la larga: también puede quedar igual o más alto.',
		'Arreglar un codo con un solo giro. Solo cambia de lado; hacen falta dos.'
	]
};
