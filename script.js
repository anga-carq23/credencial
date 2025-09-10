document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('credentialForm');
    const preview = document.getElementById('credentialPreview');
    const userPhoto = document.getElementById('userPhoto');
    const userName = document.getElementById('userName');
    const userBoleta = document.getElementById('userBoleta');
    const userMatricula = document.getElementById('userMatricula');
    const userPuesto = document.getElementById('userPuesto');
    const fechaExpedicion = document.getElementById('fechaExpedicion');
    const fechaVigencia = document.getElementById('fechaVigencia');
    const barcodeCanvas = document.getElementById('barcode');

    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const nombre = document.getElementById('nombre').value;
        const boleta = document.getElementById('boleta').value;
        const matricula = document.getElementById('matricula').value;
        const puesto = document.getElementById('puesto').value;
        const fotoInput = document.getElementById('foto');
        
        if (nombre && boleta && matricula && puesto && fotoInput.files[0]) {
            generateCredential(nombre, boleta, matricula, puesto, fotoInput.files[0]);
        }
    });

    function generateCredential(nombre, boleta, matricula, puesto, fotoFile) {
        // Mostrar información del usuario
        userName.textContent = nombre;
        userBoleta.textContent = boleta;
        userMatricula.textContent = matricula;
        userPuesto.textContent = puesto;
        
        // Calcular fechas
        const hoy = new Date();
        const expedicion = hoy.toLocaleDateString('es-MX', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
        
        // Fecha fija de vigencia: 16 de enero de 2026
        const fechaVigenciaFija = '16/01/2026';
        
        fechaExpedicion.textContent = expedicion;
        fechaVigencia.textContent = fechaVigenciaFija;
        
        // Procesar la foto
        const reader = new FileReader();
        reader.onload = function(e) {
            userPhoto.src = e.target.result;
        };
        reader.readAsDataURL(fotoFile);
        
        // Generar código de barras
        try {
            JsBarcode(barcodeCanvas, boleta, {
                format: "CODE128",
                width: 1,
                height: 20,
                displayValue: false,
                margin: 0,
                background: "#ffffff",
                lineColor: "#000000"
            });
        } catch (error) {
            console.error('Error generando código de barras:', error);
            // Fallback: mostrar el número como texto
            const ctx = barcodeCanvas.getContext('2d');
            ctx.font = '10px Arial';
            ctx.fillStyle = '#000';
            ctx.textAlign = 'center';
            ctx.fillText(boleta, barcodeCanvas.width / 2, 15);
        }
        
        // Mostrar vista previa
        preview.style.display = 'block';
        
        // Scroll hacia la vista previa
        preview.scrollIntoView({ behavior: 'smooth' });
    }
});

// Función para descargar credencial como imagen
function downloadCredential(side) {
    const credential = document.querySelector(`.credential.${side}`);
    
    // Verificar si html2canvas está disponible
    if (typeof html2canvas !== 'undefined') {
        html2canvas(credential, {
            scale: 3,
            useCORS: true,
            allowTaint: true,
            backgroundColor: null,
            logging: false
        }).then(canvas => {
            const link = document.createElement('a');
            link.download = `credencial_ESIME_${side}_${Date.now()}.png`;
            link.href = canvas.toDataURL('image/png', 1.0);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }).catch(error => {
            console.error('Error al generar imagen:', error);
            alert('Error al generar la imagen. Intenta de nuevo.');
        });
    } else {
        alert('Error: No se pudo cargar la librería necesaria para descargar las imágenes.');
    }
}

function downloadWithCanvas(element, side) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const rect = element.getBoundingClientRect();
    
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);
    
    // Crear imagen a partir del elemento HTML
    const data = new XMLSerializer().serializeToString(element);
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${rect.width}" height="${rect.height}">
            <foreignObject width="100%" height="100%">
                <div xmlns="http://www.w3.org/1999/xhtml">${data}</div>
            </foreignObject>
        </svg>
    `;
    
    const img = new Image();
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    
    img.onload = function() {
        ctx.drawImage(img, 0, 0);
        
        const link = document.createElement('a');
        link.download = `credencial_${side}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        
        URL.revokeObjectURL(url);
    };
    
    img.src = url;
}

// Función para descargar como PDF
function downloadPDF() {
    const { jsPDF } = window.jspdf;
    
    if (!jsPDF) {
        alert('Error: No se pudo cargar la librería para generar PDF.');
        return;
    }
    
    const frontCredential = document.querySelector('.credential.front');
    
    // Crear PDF con orientación vertical (portrait)
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    html2canvas(frontCredential, {
        scale: 4,
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
        logging: false
    }).then((frontCanvas) => {
        // Configurar dimensiones para el PDF
        const pdfWidth = 210; // A4 width in mm
        const pdfHeight = 297; // A4 height in mm
        
        // Dimensiones reales de credencial: 8.5cm x 5.3cm
        const credentialWidth = 53; // mm (5.3cm)
        const credentialHeight = 85; // mm (8.5cm)
        const x = (pdfWidth - credentialWidth) / 2;
        const y = 50; // margen superior
        
        // Agregar credencial centrada
        const frontImgData = frontCanvas.toDataURL('image/png');
        pdf.addImage(frontImgData, 'PNG', x, y, credentialWidth, credentialHeight);
        
        // Agregar texto indicativo
        pdf.setFontSize(12);
        pdf.setTextColor(100);
        pdf.text('CREDENCIAL IPN', pdfWidth/2, y + credentialHeight + 20, { align: 'center' });
        
        // Agregar información adicional
        pdf.setFontSize(10);
        pdf.setTextColor(150);
        pdf.text('Generado el: ' + new Date().toLocaleDateString('es-MX'), x, y + credentialHeight + 35);
        pdf.text('Tamaño real: 8.5cm x 5.3cm', x, y + credentialHeight + 45);
        pdf.text('Cortar por las líneas indicadas', x, y + credentialHeight + 55);
        
        // Agregar líneas de corte (opcionales)
        pdf.setLineWidth(0.1);
        pdf.setDrawColor(200, 200, 200);
        // Línea superior
        pdf.line(x - 5, y, x + credentialWidth + 5, y);
        // Línea inferior  
        pdf.line(x - 5, y + credentialHeight, x + credentialWidth + 5, y + credentialHeight);
        // Línea izquierda
        pdf.line(x, y - 5, x, y + credentialHeight + 5);
        // Línea derecha
        pdf.line(x + credentialWidth, y - 5, x + credentialWidth, y + credentialHeight + 5);
        
        // Descargar el PDF
        const nombreUsuario = document.getElementById('nombre').value.replace(/\s+/g, '_');
        const boleta = document.getElementById('boleta').value;
        pdf.save(`Credencial_${nombreUsuario}_${boleta}.pdf`);
        
    }).catch(error => {
        console.error('Error al generar PDF:', error);
        alert('Error al generar el PDF. Intenta de nuevo.');
    });
}

// Función alternativa de descarga usando SVG
function downloadAsSVG(side) {
    const credential = document.querySelector(`.credential.${side}`);
    const rect = credential.getBoundingClientRect();
    
    // Crear SVG
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', rect.width);
    svg.setAttribute('height', rect.height);
    
    const foreignObject = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
    foreignObject.setAttribute('width', '100%');
    foreignObject.setAttribute('height', '100%');
    
    const div = document.createElement('div');
    div.innerHTML = credential.outerHTML;
    
    foreignObject.appendChild(div);
    svg.appendChild(foreignObject);
    
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svg);
    
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.download = `credencial_${side}.svg`;
    link.href = url;
    link.click();
    
    URL.revokeObjectURL(url);
}

// Validación en tiempo real
document.getElementById('boleta').addEventListener('input', function(e) {
    // Solo permitir números
    e.target.value = e.target.value.replace(/[^0-9]/g, '');
});

document.getElementById('nombre').addEventListener('input', function(e) {
    // Capitalizar primera letra de cada palabra
    e.target.value = e.target.value.replace(/\b\w/g, letter => letter.toUpperCase());
});

document.getElementById('puesto').addEventListener('input', function(e) {
    // Capitalizar primera letra de cada palabra
    e.target.value = e.target.value.replace(/\b\w/g, letter => letter.toUpperCase());
});

document.getElementById('matricula').addEventListener('input', function(e) {
    // Convertir a mayúsculas
    e.target.value = e.target.value.toUpperCase();
});
