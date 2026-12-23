export default {
	idea: 'Un árbol en el que el hash de cada clave, leído a trozos, dice por dónde bajar. Cada nodo gasta memoria solo en los caminos que se usan.',
	analogia: 'Como un hotel en el que tu número indica planta, pasillo y puerta. En cada cruce hay un cartel que dice qué pasillos están abiertos, y solo se construyen esos.',
	partes: [
		['Hash', 'Un número calculado a partir de la clave. Aquí, el resto de dividirla entre 64, escrito con seis bits.'],
		['Trozo', 'Dos bits del hash. El primero se usa en la raíz, el segundo un nivel más abajo y el tercero en el último.'],
		['Nombre de un nodo', 'Los trozos que llevan hasta él desde la raíz. Al nodo 10 11 se llega con un primer trozo 10 y un segundo trozo 11.'],
		['Mapa de bits', 'Cuatro bits en cada nodo, uno por trozo posible. Un 1 dice que por ahí hay algo; un 0, que no.'],
		['Casillas', 'Solo hay una por cada 1 del mapa, en el mismo orden. Los unos que tiene delante un bit dicen cuántas casillas saltarse.'],
		['Lo que hay en una casilla', 'Una clave, un enlace a otro nodo o un enlace a una cubeta.'],
		['Cubeta', 'Una lista de claves distintas con el hash completo igual. Ningún trozo podría separarlas.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'n', porque: 'Se baja un nivel por trozo. En la práctica cada nodo tiene 32 caminos, y un millón de claves caben en unos cuatro niveles. El peor caso es que todas tengan el mismo hash.' },
		{ operacion: 'Insertar', mejor: '1', medio: 'log n', peor: 'n', porque: 'Es buscar el sitio y tocar un nodo. A veces hay que crear alguno más para separar dos claves.' },
		{ operacion: 'Eliminar', mejor: '1', medio: 'log n', peor: 'n', porque: 'Se busca la clave, se quita y, si algún nodo sobra, se recoge al subir.' }
	],
	memoria: 'un mapa pequeño por nodo y una casilla por cada camino usado. No hace falta reservar sitio de más ni rehacer la tabla cuando crece.',
	usos: [
		'Los diccionarios de Clojure y Scala, y los diccionarios grandes de Erlang.',
		'Guardar versiones: para cambiar una clave se copian solo los nodos de su camino. La versión vieja sigue intacta y comparte todo lo demás.',
		'Diccionarios que crecen mucho y no pueden pararse a rehacer una tabla entera.'
	],
	evitar: [
		'Si no hacen falta versiones: una tabla hash suele ser más rápida, porque llega a la clave con menos saltos.',
		'Si se necesitan las claves en orden: el hash las reparte sin respetarlo.'
	],
	errores: [
		'Usar el trozo como número de casilla. Hay que contar los unos que tiene delante en el mapa.',
		'Olvidar que dos claves distintas pueden tener el mismo hash completo. Sin cubetas, se bajaría sin fin.',
		'Dar la clave por encontrada solo porque el camino coincide. Al final hay que comparar la clave entera.',
		'Al eliminar, dejar nodos con una sola clave: el árbol se queda más alto de lo necesario.',
		'Creer que el hash de verdad es tan simple como el de aquí. En la práctica tiene 32 bits, mezcla mejor la clave y se lee de cinco en cinco, normalmente empezando por el final.'
	]
};
