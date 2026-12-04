import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { obtener } from './dashboardService.js';
import { solicitudInvalida } from '../utils/AppError.js';

const pesos = (n) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);
const fecha = (d) => new Date(d).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' });

/** CU-24: genera el informe (Excel o PDF) en el servidor con los filtros aplicados */
export async function generar(formato, filtros, nombreCategoria) {
  if (!['xlsx', 'pdf'].includes(formato)) throw solicitudInvalida('Elija el formato Excel o PDF.');
  const d = await obtener(filtros);
  if (d.sinDatos) throw solicitudInvalida('No hay información para exportar.');
  const sello = new Date().toISOString().slice(0, 10);
  const filtrosTxt = `Desde: ${filtros.desde || 'sin límite'} · Hasta: ${filtros.hasta || 'sin límite'} · Categoría: ${nombreCategoria || 'Todas'}`;
  return formato === 'xlsx'
    ? { nombre: `informe-bikestore-${sello}.xlsx`, tipo: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: await excel(d, filtrosTxt) }
    : { nombre: `informe-bikestore-${sello}.pdf`, tipo: 'application/pdf', buffer: await pdf(d, filtrosTxt) };
}

async function excel(d, filtrosTxt) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'BIKESTORE';
  const estiloCab = (ws) => { const r = ws.getRow(ws.rowCount); r.font = { bold: true, color: { argb: 'FF13202E' } }; r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5B400' } }; };

  const r = wb.addWorksheet('Resumen');
  r.columns = [{ width: 30 }, { width: 28 }];
  r.addRow(['Informe BIKESTORE']).font = { bold: true, size: 14 };
  r.addRow([filtrosTxt]);
  r.addRow([]);
  r.addRow(['Indicador', 'Valor']); estiloCab(r);
  r.addRow(['Ventas totales (COP)', d.ventas]).getCell(2).numFmt = '"$"#,##0';
  r.addRow(['Pedidos', d.pedidosTotal]);
  r.addRow(['Unidades vendidas', d.unidades]);

  const t = wb.addWorksheet('Más vendidos');
  t.columns = [{ width: 6 }, { width: 38 }, { width: 16 }, { width: 12 }, { width: 18 }];
  t.addRow(['#', 'Producto', 'Categoría', 'Unidades', 'Ingresos (COP)']); estiloCab(t);
  d.masVendidos.forEach((x, i) => t.addRow([i + 1, x.nombre, x.categoria, x.unidades, x.ingresos]).getCell(5).numFmt = '"$"#,##0');

  const a = wb.addWorksheet('Alertas');
  a.columns = [{ width: 38 }, { width: 16 }, { width: 16 }, { width: 20 }];
  a.addRow(['Producto', 'Categoría', 'Alerta', 'Unidades en bodega']); estiloCab(a);
  d.alertas.forEach((x) => a.addRow([x.nombre, x.categoria, x.existencias === 0 ? 'Agotado' : 'Stock bajo', x.existencias]));

  const p = wb.addWorksheet('Pedidos');
  p.columns = [{ width: 14 }, { width: 22 }, { width: 26 }, { width: 50 }, { width: 10 }, { width: 18 }];
  p.addRow(['Pedido', 'Fecha', 'Cliente', 'Productos', 'Unidades', 'Total (COP)']); estiloCab(p);
  d.pedidos.forEach((x) => p.addRow([x.numero_pedido, fecha(x.fecha_pedido), x.cliente, x.productos, x.unidades, x.total]).getCell(6).numFmt = '"$"#,##0');
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function pdf(d, filtrosTxt) {
  return new Promise((ok, mal) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const partes = [];
    doc.on('data', (c) => partes.push(c)); doc.on('end', () => ok(Buffer.concat(partes))); doc.on('error', mal);
    const titulo = (t) => { doc.moveDown(0.8).fontSize(13).fillColor('#13202E').text(t, { underline: false }).moveDown(0.3).fontSize(9.5).fillColor('#222'); };
    doc.rect(0, 0, doc.page.width, 70).fill('#13202E');
    doc.fillColor('#F5B400').fontSize(22).text('BIKESTORE', 40, 22, { continued: true }).fillColor('#fff').fontSize(12).text('   Informe comercial');
    doc.fillColor('#222').fontSize(9).text(filtrosTxt, 40, 82).text(`Generado: ${fecha(new Date())}`);
    titulo('Resumen');
    doc.text(`Ventas totales: ${pesos(d.ventas)}`).text(`Pedidos: ${d.pedidosTotal}`).text(`Unidades vendidas: ${d.unidades}`);
    titulo('Productos más vendidos');
    d.masVendidos.forEach((x, i) => doc.text(`${i + 1}. ${x.nombre} (${x.categoria}) · ${x.unidades} unid. · ${pesos(x.ingresos)}`));
    titulo('Alertas de existencias');
    if (!d.alertas.length) doc.text('Sin alertas: todos los productos activos tienen existencias suficientes.');
    d.alertas.forEach((x) => doc.text(`${x.existencias === 0 ? 'Agotado' : 'Stock bajo'}: ${x.nombre} (${x.categoria}) · ${x.existencias} unid.`));
    titulo('Pedidos');
    d.pedidos.slice(0, 60).forEach((x) => doc.text(`${x.numero_pedido} · ${fecha(x.fecha_pedido)} · ${x.cliente} · ${pesos(x.total)}`, { width: 500 }));
    doc.end();
  });
}
