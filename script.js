// instanciamos google charts
let googleChartInstancia = null;

// Configuración GCharts
const googleChartOpciones = {
    colors: ['#3b82f6', '#10b981', '#f59e0b'], 
    legend: { position: 'top', alignment: 'center', textStyle: { color: '#64748b', fontSize: 12 } },
    vAxis: { title: 'Unidades Vendidas', minValue: 0, gridlines: { color: '#f1f5f9' } }, 
    chartArea: { width: '85%', height: '70%' },
    animation: { duration: 600, easing: 'out', startup: true }
};

// cargamos las librerias
google.charts.load('current', {'packages':['corechart']});
google.charts.setOnLoadCallback(recargarYActualizarTablero); //llamada a la funcion del boton

// 2. esta funcion lo que hace es cada que presionemos el boton modifica los valores del JSON y los manda al gráfico redibujandolo de nuevo.
function recargarYActualizarTablero() {
    fetch('ventas.json')
        .then(respuesta => {
            if (!respuesta.ok) throw new Error();
            return respuesta.json();
        })
        .then(datosFrescos => {
            // Simulación de datos dinámicos (Mutación)
            datosFrescos.forEach(item => {
                let variacionUnidades = Math.floor(Math.random() * 51) - 25; 
                item.ventas = Math.max(10, item.ventas + variacionUnidades);
                item.ingresos = item.ventas * item.precio; 
            });

            // Renderizado simultáneo de ambos charts
            dibujarGoogleChart(datosFrescos);
            dibujarD3Chart(datosFrescos);
        })
        .catch(error => console.error("Error en la petición:", error)); //cachamos el error.
}

// GCHART datos
function dibujarGoogleChart(datos) {
    let mesesOrdenados = ['Enero', 'Febrero', 'Marzo'];
    let productos = ['Smartphone A', 'Smartphone B', 'Tablet X'];
    let matrizGoogle = [['Mes', 'Smartphone A', 'Smartphone B', 'Tablet X']];


    mesesOrdenados.forEach(mes => {
        let filaMes = [mes];
        productos.forEach(prod => {
            let registro = datos.find(d => d.mes === mes && d.producto === prod);
            filaMes.push(registro ? registro.ventas : 0);
        });
        matrizGoogle.push(filaMes);
    });
 // obtenemos el id del google chart desde el DOM
    let contenedor = document.getElementById('google_chart_div');
    if (!contenedor) return;

    let dataTable = google.visualization.arrayToDataTable(matrizGoogle);

    if (!googleChartInstancia) {
        googleChartInstancia = new google.visualization.ColumnChart(contenedor);
    }
    googleChartInstancia.draw(dataTable, googleChartOpciones);
}

// D3.js chart
function dibujarD3Chart(datos) {
    const contenedor = d3.select("#d3_chart_div");
    const anchoContenedor = contenedor.node().getBoundingClientRect().width || 500;
    const altoContenedor = 380;

    const margen = { top: 30, right: 40, bottom: 50, left: 75 };
    const anchoEfectivo = anchoContenedor - margen.left - margen.right;
    const altoEfectivo = altoContenedor - margen.top - margen.bottom;

    contenedor.select("svg").remove();

    const svg = contenedor.append("svg")
        .attr("width", anchoContenedor)
        .attr("height", altoContenedor)
      .append("g")
        .attr("transform", `translate(${margen.left},${margen.top})`);

    // Dimensiones del grafico
    const x = d3.scalePoint().domain(['Enero', 'Febrero', 'Marzo']).range([50, anchoEfectivo - 50]);
    const y = d3.scaleLinear().domain([0, d3.max(datos, d => d.ingresos) * 1.15]).range([altoEfectivo, 0]);
    const escalaRadio = d3.scaleSqrt().domain([0, d3.max(datos, d => d.ventas)]).range([0, 25]);
    const escalaColor = d3.scaleOrdinal().domain(['Smartphone A', 'Smartphone B', 'Tablet X']).range(['#3b82f6', '#10b981', '#f59e0b']);

    // ejes del grafico x
    svg.append("g")
        .attr("transform", `translate(0,${altoEfectivo})`)
        .call(d3.axisBottom(x))
        .attr("color", "#cbd5e1")
        .selectAll("text").style("fill", "#64748b").style("font-size", "12px");
//eje y
    svg.append("g")
        .call(d3.axisLeft(y).ticks(6).tickFormat(d => `$${d.toLocaleString()}`))
        .attr("color", "#cbd5e1")
        .selectAll("text").style("fill", "#64748b").style("font-size", "11px");

    svg.append("text")
        .attr("transform", "rotate(-90)").attr("y", -60).attr("x", -altoEfectivo / 2).attr("text-anchor", "middle")
        .style("fill", "#475569").style("font-size", "11px").style("font-weight", "600").text("Ingresos de Venta ($ MXN)");
//creacion del tooltip de visualizacion
    const tooltip = d3.select("#tooltip");

    // creacion de las burbujas
    svg.selectAll(".bubble")
        .data(datos)
        .enter()
        .append("circle")
        .attr("class", "bubble")
        .attr("cx", d => x(d.mes))
        .attr("fill", d => escalaColor(d.producto))
        .attr("stroke", d => d3.rgb(escalaColor(d.producto)).darker(0.5))
        .attr("stroke-width", 1.5)
        .style("opacity", 0.8)
        .style("cursor", "pointer")
        .attr("cy", altoEfectivo) // Inicio animación
        .attr("r", 0)
        .on("mouseover", function(event, d) { //contenido del tooltip sobre el hover del boton
            d3.selectAll(".bubble").style("opacity", 0.25);
            d3.select(this).style("opacity", 1).attr("stroke-width", 2.5);
            tooltip.transition().duration(100).style("opacity", 1);
            tooltip.html(`
                <div style="font-weight: bold; color: ${escalaColor(d.producto)}; border-bottom: 1px solid #475569; padding-bottom: 2px; margin-bottom: 4px;">${d.producto}</div>
                <strong>📅 Mes:</strong> ${d.mes}<br/>
                <strong>📦 Volumen:</strong> ${d.ventas} unidades<br/>
                <strong>💰 Ingresos:</strong> $${d.ingresos.toLocaleString()}
            `);
        })
        .on("mousemove", function(event) {
            const limitesCard = document.getElementById("d3_chart_div").getBoundingClientRect();
            tooltip.style("left", `${event.clientX - limitesCard.left + 15}px`)
                   .style("top", `${event.clientY - limitesCard.top - 65}px`);
        })
        .on("mouseleave", function() {
            d3.selectAll(".bubble").style("opacity", 0.8);
            d3.select(this).attr("stroke-width", 1.5);
            tooltip.transition().duration(100).style("opacity", 0);
        })
        .transition() // pequeña animacion. 
        .duration(900)
        .delay((d, i) => i * 40)
        .ease(d3.easeBackOut)
        .attr("cy", d => y(d.ingresos))
        .attr("r", d => escalaRadio(d.ventas));
}

// 5. listeners del click y redibujar dentro de las medidas de la pantalla
document.getElementById("btn-actualizar").addEventListener("click", recargarYActualizarTablero);
window.addEventListener('resize', recargarYActualizarTablero);