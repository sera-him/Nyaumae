const ids = [301511, 563324, 626638, 660671, 678882, 743213, 1430192, 1551975, 1696466, 1783262, 1896461];
for (const id of ids) {
  const url = `https://www.haohaodada.com/new/Scratch3/index.html?id=${id}`;
  try {
    const res = await fetch(url, { method: 'GET', redirect: 'follow' });
    console.log(id, res.status, res.statusText);
  } catch (e) {
    console.log(id, 'ERR', e.message);
  }
}
