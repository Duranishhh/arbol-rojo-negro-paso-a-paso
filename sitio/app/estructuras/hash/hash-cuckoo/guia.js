export default {
	idea: 'Cada clave tiene dos casas posibles, una en cada tabla. Al llegar ocupa la primera y, si había otra clave, la manda a su otra casa.',
	analogia: 'Como la cría del cuco, que echa del nido a las demás. La diferencia es que aquí quien sale tiene un segundo nido, y puede que también tenga que echar a alguien.',
	partes: [
		['Tabla A y tabla B', 'Dos arreglos del mismo tamaño. En cada casilla cabe una sola clave.'],
		['Las dos cuentas', 'Una por tabla. Convierten la clave en un número de casilla, y para la misma clave dan siempre lo mismo.'],
		['Desalojo', 'Una clave entra en una casilla ocupada y la que estaba se va a su casa de la otra tabla.'],
		['Tope', 'Los desalojos que se permiten seguidos. Si se alcanza, se para.'],
		['Rehacer', 'Sacar todas las claves, cambiar las cuentas y volver a meterlas.'],
		['Factor de carga', 'La parte de las casillas que está ocupada. Aquí no debe pasar de la mitad.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: '1', peor: '1', porque: 'Son dos casillas como mucho, siempre. Es una garantía, no una media.' },
		{ operacion: 'Insertar', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'Lo normal son muy pocos desalojos. Pero a veces hay que rehacer la tabla, y entonces se mueven todas las claves. Con mala suerte, más de una vez.' },
		{ operacion: 'Eliminar', mejor: '1', medio: '1', peor: '1', porque: 'Se busca en dos casillas y se vacía la que toca.' }
	],
	memoria: 'dos arreglos, sin enlaces ni marcas. A cambio, al menos la mitad de las casillas queda libre.',
	usos: [
		'Cuando se busca mucho más de lo que se inserta y ninguna búsqueda puede ser lenta.',
		'Aparatos de red que tienen que consultar una tabla por cada mensaje que pasa.',
		'Es la base del filtro cuckoo, que responde si algo está usando muy poca memoria.'
	],
	evitar: [
		'Si se inserta sin parar: de vez en cuando toca rehacerlo todo.',
		'Si la memoria es justa. Para llenar más de la mitad hacen falta versiones con más casas por clave o con varias claves por casilla.'
	],
	errores: [
		'Creer que insertar siempre es rápido. Lo garantizado es buscar y eliminar; insertar lo es casi siempre.',
		'No poner un tope a los desalojos: con un ciclo, el programa no terminaría nunca.',
		'Rehacer la tabla con las mismas cuentas: se puede volver al mismo atasco.',
		'Al buscar, parar porque la casilla de la tabla A está vacía. La clave puede estar en la B.',
		'Olvidar mirar la tabla B antes de insertar: la clave podría quedar repetida.'
	]
};
