export default {
	idea: 'Un montículo que no ordena nada hasta que no le queda más remedio, y entonces lo hace todo de una vez.',
	analogia: 'Como fregar los platos: dejarlos en la pila cuesta un segundo. El día que falta un plato limpio se friegan todos juntos, y luego hay para varios días.',
	partes: [
		['Lista de raíces', 'Los árboles, uno detrás de otro y en cualquier orden. Es circular: después de la última raíz viene la primera.'],
		['Puntero al mínimo', 'Señala la menor de las raíces. Con él, consultar el mínimo es inmediato.'],
		['Grado', 'Cuántos hijos tiene un nodo.'],
		['Marca', 'La lleva un nodo que sigue bajo su padre y ha perdido un hijo desde que cuelga de él. Si pierde otro, se corta también.'],
		['Tabla de grados', 'Aparece solo al sacar el mínimo. Tiene una casilla por grado y sirve para encontrar dos raíces con el mismo número de hijos.'],
		['Deuda', 'Una cuenta para medir el trabajo aplazado: 1 por cada raíz y 2 por cada marcado. Sube poco a poco y baja de golpe. Los libros la llaman potencial.']
	],
	costes: [
		{ operacion: 'Insertar', medio: '1', peor: '1', porque: 'Una raíz más y una comparación.' },
		{ operacion: 'Consultar el mínimo', medio: '1', peor: '1' },
		{ operacion: 'Unir dos montículos', medio: '1', peor: '1', porque: 'Se enganchan las dos listas de raíces.' },
		{ operacion: 'Sacar el mínimo', medio: 'log n amortizado', peor: 'n', porque: 'Una extracción suelta puede encontrarse todas las raíces por unir. Repartido entre las inserciones que las dejaron ahí, sale a poco.' },
		{ operacion: 'Disminuir un valor', medio: '1 amortizado', peor: 'n', porque: 'Un corte cuesta siempre lo mismo. Una cascada larga gasta marcas que dejaron muchos cortes anteriores.' },
		{ operacion: 'Eliminar uno cualquiera', medio: 'log n amortizado', peor: 'n' }
	],
	memoria: 'por cada valor, enlaces a su padre, a un hijo y a sus dos vecinos, además del grado y la marca.',
	usos: ['Demostrar que Dijkstra y Prim pueden ser más rápidos cuando hay muchas aristas, porque disminuyen valores sin parar.', 'Ver una idea que se repite en informática: aplazar el trabajo y hacerlo todo junto.'],
	evitar: ['En programas reales: mueve tantos enlaces que un montículo binario o uno de emparejamiento suelen ganarle.', 'Cuando ninguna operación puede tardar mucho: una extracción suelta puede ser muy lenta.'],
	errores: [
		'Decir que sacar el mínimo cuesta siempre poco. Sale a poco cuando se reparte entre todas las operaciones; una sola vez puede costar tanto como valores haya.',
		'Olvidar quitar la marca al cortar un nodo o al colgarlo de otro.',
		'Marcar una raíz. La marca solo tiene sentido en un nodo con padre.',
		'Recorrer la lista de raíces mientras se modifica: algunas se quedan sin mirar.',
		'Creer que sus árboles son como los binomiales. Después de unos cuantos cortes pueden tener cualquier forma, incluso la de una cadena.'
	]
};
