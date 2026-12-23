export default {
	idea: 'En vez de leer todos los textos para encontrar una palabra, se apunta de antemano en qué textos está cada una.',
	analogia: 'Como el índice alfabético del final de un libro: junto a cada palabra están las páginas donde sale, y nadie relee el libro entero para encontrarla.',
	partes: [
		['Documento', 'Cada texto en el que se puede buscar. Recibe un número por orden de llegada.'],
		['Diccionario', 'Todas las palabras distintas, cada una con su fila. Aquí es una tabla hash, y las filas se dibujan en el orden en que aparecieron.'],
		['Lista de documentos', 'Los números de los documentos en los que sale una palabra, de menor a mayor y sin repetir.'],
		['Cursor', 'La marca que dice por qué número vamos al recorrer una lista. Para buscar dos palabras hacen falta dos.'],
		['Por qué «invertido»', 'Un documento lleva a sus palabras. El índice va al revés: de cada palabra a sus documentos.']
	],
	costes: [
		{ operacion: 'Indexar un documento', medio: 'n', peor: 'n', porque: 'Aquí n son las palabras del documento, y se cuenta con un buen reparto en la tabla hash. Cada palabra cuesta lo mismo: encontrar su fila y apuntar al final.' },
		{ operacion: 'Buscar una palabra', medio: '1', peor: 'n', porque: 'Llegar a la fila es inmediato de media; el peor caso es que todas las palabras caigan en la misma cubeta. Leer la lista cuesta, además, un poco por cada documento encontrado.' },
		{ operacion: 'Buscar dos palabras', mejor: '1', medio: 'n', peor: 'n', porque: 'Aquí n es lo que miden las dos listas juntas. En cada comparación avanza al menos un cursor, y nunca retroceden. El mejor caso es pedir las dos y que una no tenga fila: no hay nada que recorrer.' }
	],
	memoria: 'una fila por palabra distinta y un número por cada palabra distinta de cada documento.',
	usos: [
		'Los buscadores: es la pieza central de programas como Lucene y Elasticsearch.',
		'Buscar dentro del correo, de una tienda o de los apuntes sin abrir cada texto.',
		'Encontrar qué productos tienen varias etiquetas a la vez, mezclando la lista de cada una.'
	],
	evitar: [
		'Si hay pocos textos y se busca una sola vez: leerlos cuesta menos que preparar el índice.',
		'Si los textos cambian sin parar: cada cambio obliga a retocar muchas listas.',
		'Si se buscan trozos sueltos dentro de una palabra: el diccionario solo conoce palabras enteras.'
	],
	errores: [
		'Creer que es una estructura nueva desde cero. Es una combinación de dos conocidas: un diccionario y muchas listas ordenadas.',
		'Dejar las listas sin ordenar. Al mezclarlas, un cursor podría pasar de largo sobre un documento que sí valía.',
		'Avanzar el cursor del número mayor. Hay que avanzar el del menor: el mayor todavía puede aparecer en la otra lista.',
		'Apuntar el mismo documento dos veces porque la palabra se repite en él.',
		'Guardar «Gato» y «gato» como palabras distintas. Antes de indexar, y también antes de buscar, todo se pasa a minúsculas.'
	]
};
