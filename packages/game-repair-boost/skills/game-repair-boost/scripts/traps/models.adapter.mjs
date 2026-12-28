// адаптер ловушек: тело само сообщает, насколько ушло под пол
export default { async start(page) { await page.waitForTimeout(300); }, probe: page => page.evaluate(() => window.trapPen()) };
