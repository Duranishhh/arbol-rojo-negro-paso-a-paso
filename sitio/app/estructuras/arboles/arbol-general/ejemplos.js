// Los árboles de ejemplo. Un nodo sin hijos es solo su nombre; los demás son una
// lista con el nombre delante y los hijos detrás.

export const EJEMPLOS = {
	carpetas: { titulo: 'Un disco con carpetas', arbol: ['Disco', ['Fotos', 'Playa', 'Nieve', 'Gatos'], 'Música', ['Textos', 'Cartas', ['Clases', 'Notas']]] },
	estrella: { titulo: 'Todas en la misma carpeta', arbol: ['Fotos', 'Playa', 'Nieve', 'Gatos', 'Bodas', 'Barcos'] },
	cadena: { titulo: 'Una dentro de otra', arbol: ['Viajes', ['Europa', ['Italia', ['Roma', 'Museos']]]] },
	numeros: { titulo: 'Nueve números', arbol: ['1', ['2', '5', '6'], '3', ['4', ['7', '8', '9']]] },
	vacio: { titulo: 'Vacío', arbol: null }
};
