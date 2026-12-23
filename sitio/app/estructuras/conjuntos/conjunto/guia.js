export default {
	idea: 'Un conjunto solo sabe decir si un valor está o no está. No lo guarda dos veces ni recuerda en qué orden llegó.',
	analogia: 'Como la lista de invitados de una fiesta: en la puerta solo importa si tu nombre está. Para saber a quién invitar entre dos amigos, se juntan las dos listas y nadie recibe dos invitaciones.',
	partes: [
		['Valor', 'Lo que se guarda. Cada uno aparece, como mucho, una vez.'],
		['Unión, A ∪ B', 'Lo que está en A, en B o en los dos.'],
		['Intersección, A ∩ B', 'Lo que está en A y también en B.'],
		['Diferencia, A − B', 'Lo que está en A y no en B. Es distinta de B − A.'],
		['Contenido, A ⊆ B', 'A está dentro de B si todos sus valores están también en B.'],
		['Cubeta', 'Solo con tabla hash: el compartimento en el que se juntan los valores que dan el mismo resto.'],
		['Cursor', 'Solo con arreglo ordenado: una marca que dice por dónde vamos. Nunca retrocede, así que basta una pasada por cada conjunto.'],
		['Conjunto vacío', 'El que no tiene ningún valor. Es una respuesta normal: por ejemplo, la intersección de dos conjuntos sin nada en común.']
	],
	memoria: 'los valores y, en la tabla hash, también las cubetas vacías.',
	usos: [
		'Quitar repetidos: se añade todo a un conjunto y sale cada cosa una vez.',
		'Recordar lo que ya se ha visto, como las páginas que un buscador ya ha visitado.',
		'Encontrar lo que tienen en común dos listas: amigos, etiquetas, permisos.',
		'Saber qué falta: lo que hay en un sitio menos lo que hay en otro.'
	],
	evitar: [
		'Si importa cuántas veces aparece cada valor. Para eso está el multiconjunto, que guarda cada valor con su cuenta.',
		'Si cada valor lleva un dato asociado, como un nombre con su teléfono. Eso es un diccionario.'
	],
	errores: [
		'Creer que un conjunto es lo mismo que una tabla hash. El conjunto es lo que se promete; la tabla o el arreglo ordenado son dos maneras de cumplirlo.',
		'Pensar que la tabla hash gana siempre: no sabe cuál es el menor ni da los valores en orden.',
		'Contar con el orden en que salen los valores. Un conjunto, por sí solo, no promete ninguno.',
		'Cambiar el orden de una diferencia: A − B y B − A son preguntas distintas.',
		'Modificar un valor después de guardarlo. Se queda en el sitio que le tocaba antes y ya no se encuentra.'
	]
};
