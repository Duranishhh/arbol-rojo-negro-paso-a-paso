export default {
	idea: 'Un árbol de búsqueda que usa dos colores para no dejar que ningún camino se alargue demasiado.',
	analogia: 'Imagina una escalera en la que solo cuentan los peldaños negros. Todos los caminos tienen los mismos; los rojos son peldaños extra y nunca puede haber dos seguidos.',
	partes: [
		['Color', 'Un solo dato más por nodo. No indica nada del valor: solo sirve para equilibrar.'],
		['Altura negra', 'Cuántos negros hay desde un nodo hasta abajo. Es la misma por cualquier camino.'],
		['Tío y hermano', 'El otro hijo del abuelo y el otro hijo del padre. Su color decide qué arreglo toca.'],
		['Doble negro', 'Una marca que solo existe durante un borrado: a ese camino le falta un negro.']
	],
	costes: [
		{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'El camino más largo no puede pasar del doble del más corto: como mucho alterna rojos con los mismos negros.' },
		{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: 'Bajar hasta su sitio y, si acaso, subir pintando. Nunca más de dos giros.' },
		{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: 'Nunca más de tres giros.' }
	],
	memoria: 'un color por nodo, que cabe en un solo bit.',
	usos: ['Los mapas y conjuntos ordenados de casi todas las bibliotecas estándar.', 'El reparto de turnos de procesador de Linux durante muchos años.'],
	evitar: ['Si casi solo se busca: un AVL queda algo más bajo.', 'Si no importa el orden: una tabla hash suele ser más rápida.', 'En disco: un árbol B lee muchos valores de una vez.'],
	errores: [
		'Creer que rojo y negro alternan por niveles. Puede haber varios negros seguidos.',
		'Girar el abuelo cuando hay un triángulo: los dos rojos siguen juntos.',
		'Olvidar que al pintar el abuelo de rojo el problema puede reaparecer más arriba.'
	]
};
