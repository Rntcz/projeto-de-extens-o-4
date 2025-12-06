// Recupera dados do localStorage
let consumoDiario = JSON.parse(localStorage.getItem('consumoDiario')) || [];

// Converte dados antigos para data e valor
consumoDiario = consumoDiario.map(item => {
    if (typeof item === 'number') return {data: new Date().toISOString().split('T')[0], valor: item};
    return item;
});

let ctx = document.getElementById('graficoConsumo').getContext('2d');

let grafico = new Chart(ctx, {
    type: 'line',
    data: {
        labels: consumoDiario.map(item => formatarData(item.data)),
        datasets: [{
            label: 'Consumo (kWh)',
            data: consumoDiario.map(item => item.valor),
            borderColor: '#00796b',
            backgroundColor: 'rgba(0, 121, 107, 0.2)',
            fill: true,
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true } }
    }
});

function abrirAba(id, event) {
    let abas = document.querySelectorAll('.conteudo-aba');
    abas.forEach(aba => aba.style.display = 'none');
    document.getElementById(id).style.display = 'block';

    let botoes = document.querySelectorAll('.aba-btn');
    botoes.forEach(btn => btn.classList.remove('active'));
    if (event && event.currentTarget) {
        event.currentTarget.classList.add('active');
    }
}

// Inicialização
window.onload = function() {
    abrirAba('apresentacao');

    if (consumoDiario.length > 0) {
        atualizarGrafico();
        atualizarAlertas(consumoDiario);
    }

    // carrega mês atual no filtro
    let mesAtual = new Date();
    let ano = mesAtual.getFullYear();
    let mes = String(mesAtual.getMonth() + 1).padStart(2, '0');
    document.getElementById('mesFiltro').value = `${ano}-${mes}`;

    filtrarMes();
};

function adicionarConsumo() {
    let inputConsumo = document.getElementById('consumo');
    let inputData = document.getElementById('dataConsumo');
    let valor = parseFloat(inputConsumo.value);
    let data = inputData.value;

    if (isNaN(valor) || valor < 0) {
        alert('Digite um valor válido de consumo.');
        return;
    }

    if (!data) {
        alert('Selecione uma data.');
        return;
    }

    consumoDiario.push({data, valor});
    localStorage.setItem('consumoDiario', JSON.stringify(consumoDiario));

    filtrarMes();
    atualizarAlertas(consumoDiario);

    inputConsumo.value = '';
    inputData.value = '';
}

function atualizarGrafico(dados = consumoDiario) {
    grafico.data.labels = dados.map(item => formatarData(item.data));
    grafico.data.datasets[0].data = dados.map(item => item.valor);
    grafico.update();
    gerarRelatorio(dados);
}

// Atualiza alertas de gasto baseado nas bandeiras
function atualizarAlertas(dados) {
    const alertaContainer = document.getElementById('alertas');
    const alerta = document.getElementById('alerta');

    if (dados.length === 0) {
        alertaContainer.innerHTML = `<h2>⚡ Gasto Mensal</h2><p>Nenhum consumo registrado ainda.</p>`;
        return;
    }

    // Soma do consumo do mês filtrado
    let filtro = document.getElementById('mesFiltro').value;
    let dadosFiltrados = filtro ? dados.filter(item => item.data.startsWith(filtro)) : dados;
    let totalConsumo = dadosFiltrados.reduce((a,b) => a + b.valor, 0);

    const tarifaCPFL = 0.70; // Tarifa base por kWh

    // Valores bandeira CPFL
    const bandeiras = [
        {cor: 'Verde', valor: 0},
        {cor: 'Amarela', valor: 0.01885},
        {cor: 'Vermelha 1', valor: 0.04463},
        {cor: 'Vermelha 2', valor: 0.07877},
    ];

    // Calculo dos custos da bandeira

    let lista = bandeiras.map(b => {
        let custo = totalConsumo * tarifaCPFL;
        if (b.valor > 0) {
            custo += totalConsumo * tarifaCPFL* b.valor; 
        }     
        return `<li>⚡ ${b.cor}: R$ ${(custo).toFixed(2)}</li>`
    }).join('');

    alertaContainer.innerHTML = `
        <h2>⚡ Gasto Mensal</h2>
        <p>Cálculo feito com base nas tarifas CPFL:</p>
        <ul id="alertaLista">
            ${lista}
        </ul>
    `;
}

function gerarRelatorio(dados = consumoDiario) {
    let info = document.getElementById('relatorioInfo');
    if (dados.length === 0) {
        info.innerHTML = `<p>Nenhum consumo registrado para este período.</p>`;
        return;
    }

    let total = dados.reduce((a,b) => a + b.valor, 0).toFixed(2);
    let media = (total / dados.length).toFixed(2);

    info.innerHTML = `
        <p>Consumo total: ${total} kWh</p>
        <p>Média diária: ${media} kWh</p>
    `;
}

// Filtra por mês
function filtrarMes() {
    let filtro = document.getElementById('mesFiltro').value;
    let mesSelecionado = document.getElementById('mesSelecionado');

    if (!filtro) {
        mesSelecionado.textContent = 'Nenhum mês selecionado';
        atualizarGrafico();
        atualizarAlertas(consumoDiario);
        return;
    }

    let [ano, mes] = filtro.split('-');
    let nomesMeses = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
    mesSelecionado.textContent = `${nomesMeses[parseInt(mes,10)-1]} de ${ano}`;

    let dadosFiltrados = consumoDiario.filter(item => item.data.startsWith(filtro));
    atualizarGrafico(dadosFiltrados);
    atualizarAlertas(dadosFiltrados);
}

// data dia/mes
function formatarData(data) {
    let partes = data.split('-');
    if (partes.length !== 3) return data;
    return `${partes[2]}/${partes[1]}`;
}
