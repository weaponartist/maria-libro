// ---------- Language (Spanish / English) ----------
const STRINGS = {
  es: {
    items: 'Artículos', sellers: 'Vendedoras', summary: 'Resumen', search: 'Buscar...',
    all: 'Todos', available: 'Disponible', with_seller: 'Con vendedora', sold: 'Vendido',
    noItems: 'Todavía no hay artículos. Toca + para agregar el primero.',
    noSellers: 'Todavía no hay vendedoras. Toca + para agregar una.',
    noMatch: 'No hay resultados.', nobodyOwes: 'Nadie te debe nada ahora 🎉',
    totalOwed: 'Te deben en total', inventoryValue: 'Valor disponible', itemsSold: 'Vendidos', itemsAvailable: 'Disponibles',
    owedBySeller: 'Quién te debe', exportBackup: 'Guardar respaldo', importBackup: 'Cargar respaldo',
    cancel: 'Cancelar', save: 'Guardar', close: 'Cerrar', edit: 'Editar',
    addItem: 'Agregar artículo', editItem: 'Editar artículo', addPhoto: 'Agregar foto',
    name: 'Nombre o descripción', namePh: 'ej. Vestido rojo de flores, aros de oro...',
    category: 'Categoría', categoryPh: 'ej. Vestido, Cartera, Joyas, Zapatos...', price: 'Precio ($)', status: 'Estado',
    seller: 'Vendedora', none: '— Ninguna —', notes: 'Notas', notesPh: 'Opcional',
    payments: 'Pagos que te han hecho', noPayments: 'Sin pagos todavía', addPayment: 'Anotar pago', amount: 'Monto',
    paidSum: 'Pagado', leftSum: 'Falta', remove: 'Quitar',
    deleteItem: 'Borrar artículo', addSeller: 'Agregar vendedora', editSeller: 'Editar vendedora', phone: 'Teléfono (con +código de país)',
    deleteSeller: 'Borrar vendedora', owed: 'Debe', itemsCount: 'Artículos', sendText: 'Enviar mensaje de texto', whatsapp: 'Recordar por WhatsApp',
    noSeller: 'Sin vendedora', owes: 'Debe', paidFull: 'Pagado completo', soldPaid: 'Vendido · Pagado', soldOwes: 'Vendido · Debe',
    nItems: n => n + (n === 1 ? ' artículo' : ' artículos'),
    needItemName: 'Escribe un nombre o descripción del artículo.', needName: 'Escribe un nombre.',
    needAmount: 'Escribe un monto mayor que cero.',
    confirmItem: '¿Borrar este artículo? No se puede deshacer.', confirmPayment: '¿Quitar este pago?',
    confirmSellerItems: 'Esta vendedora tiene artículos. ¿Borrarla igual? Los artículos quedan sin vendedora, no se borran.',
    confirmSeller: '¿Borrar esta vendedora?',
    confirmImport: 'Esto reemplaza todos los datos actuales con el respaldo. ¿Continuar?',
    imported: 'Respaldo cargado.', badFile: 'No se pudo leer el archivo. Tiene que ser un respaldo de esta app.',
    saveFailed: '⚠️ NO se guardó. Puede que el teléfono esté sin espacio. Guarda un respaldo ahora (en Resumen).',
    loadFailed: '⚠️ No se pudieron leer tus datos. No agregues nada todavía y pide ayuda.',
    badPhoto: 'No se pudo usar esa foto.',
    waMessage: (name, amount) => `Hola ${name}, tienes ${amount} pendiente. ¡Gracias!`,
    otherLang: 'English'
  },
  en: {
    items: 'Items', sellers: 'Sellers', summary: 'Summary', search: 'Search...',
    all: 'All', available: 'Available', with_seller: 'With Seller', sold: 'Sold',
    noItems: 'No items yet. Tap + to add your first one.', noSellers: 'No sellers yet. Tap + to add one.',
    noMatch: 'No matching items.', nobodyOwes: 'Nobody owes anything right now 🎉',
    totalOwed: 'Total owed to you', inventoryValue: 'Available value', itemsSold: 'Items sold', itemsAvailable: 'Items available',
    owedBySeller: 'Who owes you', exportBackup: 'Save backup', importBackup: 'Load backup',
    cancel: 'Cancel', save: 'Save', close: 'Close', edit: 'Edit',
    addItem: 'Add item', editItem: 'Edit item', addPhoto: 'Add photo',
    name: 'Name / description', namePh: 'e.g. Red floral maxi dress, gold hoops...',
    category: 'Category', categoryPh: 'e.g. Dress, Purse, Jewelry, Shoes...', price: 'Price ($)', status: 'Status',
    seller: 'Seller', none: '— None —', notes: 'Notes', notesPh: 'Optional',
    payments: 'Payments made to you', noPayments: 'No payments yet', addPayment: 'Add payment', amount: 'Amount',
    paidSum: 'Paid', leftSum: 'Left', remove: 'Remove',
    deleteItem: 'Delete item', addSeller: 'Add seller', editSeller: 'Edit seller', phone: 'Phone (with +country code)',
    deleteSeller: 'Delete seller', owed: 'Owes', itemsCount: 'Items', sendText: 'Send a text', whatsapp: 'Remind on WhatsApp',
    noSeller: 'No seller', owes: 'Owes', paidFull: 'Paid in full', soldPaid: 'Sold · Paid', soldOwes: 'Sold · Owes',
    nItems: n => n + (n === 1 ? ' item' : ' items'),
    needItemName: 'Please enter a name or description for the item.', needName: 'Please enter a name.',
    needAmount: 'Enter an amount above zero.',
    confirmItem: 'Delete this item? This cannot be undone.', confirmPayment: 'Remove this payment?',
    confirmSellerItems: 'This seller has items assigned. Delete anyway? Items will be unassigned, not deleted.',
    confirmSeller: 'Delete this seller?',
    confirmImport: 'This will replace all current data with the backup. Continue?',
    imported: 'Backup restored.', badFile: 'Could not read that file. Make sure it is a backup from this app.',
    saveFailed: '⚠️ NOT saved. The phone may be out of space. Save a backup now (in Summary).',
    loadFailed: '⚠️ Could not read your data. Do not add anything yet and ask for help.',
    badPhoto: 'Could not use that photo.',
    waMessage: (name, amount) => `Hi ${name}, you have ${amount} pending. Thank you!`,
    otherLang: 'Español'
  }
};
let lang = 'es';
try { lang = localStorage.getItem('mariaLang') === 'en' ? 'en' : 'es'; } catch (e) {}
const t = key => STRINGS[lang][key];

function applyLanguage() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  const cats = lang === 'es'
    ? ['Vestido', 'Blusa', 'Pantalón / Falda', 'Zapatos', 'Cartera', 'Joyas', 'Accesorio', 'Otro']
    : ['Dress', 'Top', 'Bottoms', 'Shoes', 'Bag / Purse', 'Jewelry', 'Accessory', 'Other'];
  document.getElementById('categoryOptions').innerHTML = cats.map(c => `<option value="${c}">`).join('');
  document.getElementById('langBtn').textContent = t('otherLang');
}
