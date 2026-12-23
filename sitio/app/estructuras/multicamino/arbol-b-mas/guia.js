export default {
	idea: 'Un árbol B con todos los datos en las hojas, enlazadas en fila. Arriba solo hay señales que dicen por dónde bajar.',
	analogia: 'Como una enciclopedia en varios tomos. En el lomo pone por qué palabra empieza cada uno: el lomo orienta, pero la definición está dentro. Y al acabar un tomo se sigue con el de al lado.',
	partes: [
		['Hoja', 'Donde están los datos, todos y en orden. Todas las hojas están al mismo nivel.'],
		['Señal', 'Una clave de los nodos de arriba. No es un dato, solo un cartel: lo menor, a su izquierda; lo igual o mayor, a su derecha.'],
		['Lectura de disco', 'Traer un nodo entero a la memoria. Es lo más lento, y por eso se cuenta: cuantas más claves quepan en un nodo, menos niveles y menos lecturas.'],
		['Enlace entre hojas', 'Cada hoja sabe cuál es la siguiente. Así se lee un tramo entero sin volver a subir.'],
		['Orden', 'El máximo de hijos de un nodo. Con orden 4: hasta 4 hijos y hasta 3 claves. En la práctica, en las hojas suelen caber menos claves que arriba, porque cada una lleva sus datos.'],
		['Mínimo', 'Una hoja tiene que estar al menos medio llena de claves; un nodo de señales, tener al menos la mitad de los hijos. Por eso el mínimo de claves no siempre coincide. La raíz está exenta.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: 'log n', medio: 'log n', peor: 'log n', porque: 'Siempre se llega hasta una hoja: una lectura por nivel, ni más ni menos.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Bajar hasta la hoja y, en el peor caso, dividir un nodo por nivel al volver.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'Bajar hasta la hoja y, en el peor caso, unir dos nodos por nivel al volver.' },
		{ operacion: 'Leer un tramo', medio: 'log n + k', peor: 'log n + k', porque: 'Bajar una vez y, después, seguir los enlaces. Aquí k son las claves del tramo: si las abarca todas, se leen todas las hojas.' }
	],
	memoria: 'hay siempre una señal menos que hojas. Con cientos de claves por hoja, lo que se repite arriba es casi nada.',
	usos: [
		'Bases de datos: MySQL guarda así las filas de sus tablas, y SQL Server y Oracle, sus índices. SQLite también tiene los datos solo en las hojas, pero sin enlazarlas.',
		'Consultas por tramos: las ventas de marzo, los apellidos que empiezan por M, los precios entre 10 y 20.',
		'Sistemas de archivos como XFS y ReFS.'
	],
	evitar: [
		'Si todo cabe en memoria y se busca de una en una, un árbol equilibrado o una tabla hash son más sencillos.',
		'Si se escribe muchísimo más de lo que se lee, un árbol LSM aprovecha mejor el disco.'
	],
	errores: [
		'Copiar y subir no es lo mismo. Al dividir una hoja, la clave se copia arriba y su dato se queda; al dividir un nodo de señales, sube y no deja copia.',
		'Dar por encontrada una clave al verla arriba. Puede ser la señal de una clave que ya se eliminó.',
		'Olvidar el enlace al dividir o al unir hojas: buscar seguiría funcionando, pero al leer un tramo faltarían claves.',
		'Bajar la señal al unir dos hojas. En las hojas se tira; solo baja cuando se unen nodos de señales.',
		'Mezclar convenios. Aquí lo que es igual a la señal va a la derecha; otros libros lo ponen a la izquierda, y no se pueden combinar.'
	]
};
