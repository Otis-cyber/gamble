const STORAGE_KEY = 'rng_arena_db';
const STORAGE_USER = 'rng_arena_user';

const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authScreen = document.getElementById('authScreen');
const dashboard = document.getElementById('dashboard');
const topUserPanel = document.getElementById('topUserPanel');
const logoutBtn = document.getElementById('logoutBtn');
const statUser = document.getElementById('statUser');
const statCoins = document.getElementById('statCoins');
const statRolls = document.getElementById('statRolls');
const statItems = document.getElementById('statItems');
const rollBtn = document.getElementById('rollBtn');
const rollResult = document.getElementById('rollResult');
const resultRarity = document.getElementById('resultRarity');
const resultName = document.getElementById('resultName');
const resultDesc = document.getElementById('resultDesc');
const rollHistory = document.getElementById('rollHistory');
const inventoryGrid = document.getElementById('inventoryGrid');
const shopGrid = document.getElementById('shopGrid');
const tradeItemSelect = document.getElementById('tradeItemSelect');
const tradePrice = document.getElementById('tradePrice');
const tradeNote = document.getElementById('tradeNote');
const createTradeBtn = document.getElementById('createTradeBtn');
const tradeOffersElm = document.getElementById('tradeOffers');
const gambleAmount = document.getElementById('gambleAmount');
const gambleSafeBtn = document.getElementById('gambleSafeBtn');
const gambleRiskBtn = document.getElementById('gambleRiskBtn');
const gambleResult = document.getElementById('gambleResult');
const leaderboardList = document.getElementById('leaderboardList');
const playerCard = document.getElementById('playerCard');
const playerTopItems = document.getElementById('playerTopItems');
const rollStage = document.getElementById('rollStage');
const rollCards = document.getElementById('rollCards');
const adminTab = document.getElementById('adminTab');
const adminUsers = document.getElementById('adminUsers');
const adminTrades = document.getElementById('adminTrades');
const tabs = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');

const rarityDefinitions = [
  { key: 'common', label: 'Common', color: '#9aa7ff', weight: 80000, count: 1000, prefix: 'Urban' },
  { key: 'rare', label: 'Rare', color: '#64a7ff', weight: 12000, count: 520, prefix: 'Phantom' },
  { key: 'epic', label: 'Epic', color: '#c482ff', weight: 5000, count: 260, prefix: 'Solar' },
  { key: 'legendary', label: 'Legendary', color: '#ffb96f', weight: 2000, count: 120, prefix: 'Aether' },
  { key: 'mythic', label: 'Mythic', color: '#ff78a4', weight: 900, count: 60, prefix: 'Stellar' },
  { key: 'exotic', label: 'Exotic', color: '#65ffdf', weight: 90, count: 30, prefix: 'Spectral' },
  { key: 'mega', label: 'Mega', color: '#ff9e51', weight: 9, count: 9, prefix: 'Oblivion' },
  { key: 'cataclysm', label: 'Cataclysm', color: '#ff5252', weight: 1, count: 1, prefix: 'Eternal' },
];

const shopItems = [
  { id: 'cache', title: 'Mystery Cache', price: 1200, type: 'cosmetic', desc: 'Koop een mystery item van Epic of hoger.', button: 'Koop voor 1200 coins' },
  { id: 'collector', title: 'Collector Case', price: 2500, type: 'bundle', amount: 3, desc: 'Krijg 3 unieke cosmetics uit je collectie-range.', button: 'Koop voor 2500 coins' },
  { id: 'rollpass', title: 'Roll Pass', price: 900, type: 'coins', coins: 1200, desc: 'Verdien extra coins voor nieuwe rolls.', button: 'Koop voor 900 coins' },
];

let db = null;
let currentUser = null;

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne(array) {
  return array[randomBetween(0, array.length - 1)];
}

function buildCosmetics() {
  const assets = [];
  const baseNames = ['Blade', 'Wings', 'Mask', 'Wrap', 'Visor', 'Aura', 'Crown', 'Rift', 'Phantom', 'Pulse', 'Nova', 'Shard', 'Saber', 'Bolt', 'Halo'];
  const suffixes = ['of Dawn', 'of Night', 'from Beyond', 'of the Rift', 'of Infinity', 'of the Void', 'of Legends', 'of Serenity'];
  let nextId = 1;

  rarityDefinitions.forEach((rarity) => {
    for (let index = 1; index <= rarity.count; index += 1) {
      const name = `${rarity.prefix} ${pickOne(baseNames)} ${index}`;
      const desc = `${rarity.label} cosmetic met unieke glow en een collector finish.`;
      assets.push({
        id: nextId,
        name,
        rarity: rarity.key,
        label: rarity.label,
        description: desc,
        color: rarity.color,
        detail: `${name} ${pickOne(suffixes)}`,
      });
      nextId += 1;
    }
  });

  return assets;
}

function initDatabase() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      db = JSON.parse(stored);
    } catch (error) {
      db = null;
    }
  }

  if (!db || !db.cosmetics || !db.users) {
    db = {
      cosmetics: buildCosmetics(),
      users: {},
      tradeOffers: [],
    };
  }

  if (!db.users.admin12) {
    const inventory = {};
    db.cosmetics.forEach((item) => {
      inventory[item.id] = 1;
    });
    db.users.admin12 = {
      username: 'admin12',
      password: 'admin12',
      coins: 9999999,
      inventory,
      rollHistory: [],
      stats: { rolls: 0, competitionScore: 9999 },
      isAdmin: true,
      createdAt: new Date().toISOString(),
    };
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function saveDatabase() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function setCurrentUser(username) {
  if (!username) {
    currentUser = null;
    localStorage.removeItem(STORAGE_USER);
    return;
  }
  currentUser = db.users[username];
  localStorage.setItem(STORAGE_USER, username);
}

function loadCurrentUser() {
  const savedUser = localStorage.getItem(STORAGE_USER);
  if (savedUser && db.users[savedUser]) {
    currentUser = db.users[savedUser];
  }
}

function getUserInventoryEntries(user) {
  return Object.keys(user.inventory || {}).map((id) => ({
    item: db.cosmetics.find((cosmetic) => cosmetic.id === Number(id)),
    count: user.inventory[id],
  })).filter((entry) => entry.item);
}

function weightedRarityPick() {
  const totalWeight = rarityDefinitions.reduce((sum, rarity) => sum + rarity.weight, 0);
  let random = randomBetween(1, totalWeight);
  for (const rarity of rarityDefinitions) {
    if (random <= rarity.weight) {
      return rarity;
    }
    random -= rarity.weight;
  }
  return rarityDefinitions[0];
}

function getRandomCosmeticByRarity(rarityKey) {
  const pool = db.cosmetics.filter((item) => item.rarity === rarityKey);
  return pickOne(pool);
}

function getCompetitionValue(rarityKey) {
  const values = {
    common: 2,
    rare: 10,
    epic: 40,
    legendary: 110,
    mythic: 260,
    exotic: 560,
    mega: 1250,
    cataclysm: 4200,
  };
  return values[rarityKey] || 0;
}

function playRollStage(finalCosmetic) {
  rollStage.classList.remove('hidden');
  rollCards.innerHTML = '';
  const previewKinds = ['common', 'rare', 'epic', 'legendary', 'mythic'];
  const previewCards = [...Array(5)].map((_, index) => {
    if (index === 4) return { item: finalCosmetic, rarity: finalCosmetic.rarity };
    const rarity = previewKinds[index] || pickOne(previewKinds);
    return { item: getRandomCosmeticByRarity(rarity), rarity };
  });

  previewCards.forEach((entry, index) => {
    const card = document.createElement('div');
    card.className = `roll-stage-card ${entry.rarity}`;
    card.innerHTML = `
      <div>
        <span class="card-rarity">${entry.item.label}</span>
      </div>
      <h4 class="card-title">${entry.item.name}</h4>
      <div class="card-value">${entry.item.description}</div>
    `;
    card.style.animationDelay = `${index * 0.14}s`;
    card.classList.add('pop');
    rollCards.appendChild(card);
  });

  setTimeout(() => {
    rollStage.classList.add('hidden');
    showRollResult(finalCosmetic);
  }, 1600);
}

function rollCosmetic() {
  if (!currentUser) return;
  if (currentUser.coins < 100) {
    alert('Je hebt niet genoeg coins om te rollen.');
    return;
  }

  rollBtn.disabled = true;
  rollBtn.textContent = 'Rolling...';
  rollResult.classList.add('rolling');
  resultRarity.className = 'item-badge common';
  resultRarity.textContent = 'Rolling';
  resultName.textContent = 'Mystery cosmetic wordt opgeroepen...';
  resultDesc.textContent = 'Bereid je voor op een epische onthulling met licht, explosie en zeldzaamheid.';

  currentUser.coins -= 100;
  currentUser.stats.rolls += 1;

  const rarity = weightedRarityPick();
  const cosmetic = getRandomCosmeticByRarity(rarity.key);
  currentUser.inventory[cosmetic.id] = (currentUser.inventory[cosmetic.id] || 0) + 1;
  currentUser.stats.competitionScore = (currentUser.stats.competitionScore || 0) + getCompetitionValue(cosmetic.rarity);

  const rollEvent = {
    timestamp: new Date().toISOString(),
    id: cosmetic.id,
    name: cosmetic.name,
    rarity: cosmetic.rarity,
    description: cosmetic.description,
  };
  currentUser.rollHistory.unshift(rollEvent);
  if (currentUser.rollHistory.length > 12) currentUser.rollHistory.pop();

  saveDatabase();
  updateUI();
  playRollStage(cosmetic);
}

function showRollResult(cosmetic) {
  rollResult.classList.remove('rolling');
  rollResult.classList.add('reveal');
  rollResult.style.borderColor = cosmetic.color;
  resultRarity.className = `item-badge ${cosmetic.rarity}`;
  resultRarity.textContent = cosmetic.label;
  resultName.textContent = cosmetic.name;
  resultDesc.textContent = `${cosmetic.description} ${cosmetic.detail ? '(' + cosmetic.detail + ')' : ''}`;
  window.setTimeout(() => {
    rollResult.classList.remove('reveal');
    rollBtn.disabled = false;
    rollBtn.textContent = 'Roll';
  }, 1100);
}

function showTab(tabName) {
  tabs.forEach((button) => {
    button.classList.toggle('active', button.dataset.tab === tabName);
  });
  tabPanels.forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== `tab-${tabName}`);
  });
}

function updateUI() {
  if (!currentUser) return;
  authScreen.classList.add('hidden');
  dashboard.classList.remove('hidden');
  topUserPanel.innerHTML = `Logged in als <strong>${currentUser.username}</strong>`;
  statUser.textContent = currentUser.username;
  statCoins.textContent = currentUser.coins.toLocaleString();
  statRolls.textContent = currentUser.stats.rolls || 0;
  statItems.textContent = getUserInventoryEntries(currentUser).reduce((sum, entry) => sum + entry.count, 0);

  adminTab.classList.toggle('hidden', !currentUser.isAdmin);
  if (currentUser.isAdmin) {
    adminTab.classList.remove('hidden');
  }

  renderPlayerCard();
  renderLeaderboard();
  renderHistory();
  renderInventory();
  renderShop();
  renderTradeForm();
  renderTradeOffers();
  renderAdminPanel();
}

function renderPlayerCard() {
  playerTopItems.innerHTML = '';
  const entries = getUserInventoryEntries(currentUser).sort((a, b) => getCompetitionValue(b.item.rarity) - getCompetitionValue(a.item.rarity)).slice(0, 3);
  playerTopItems.innerHTML = entries.length
    ? entries.map(({ item }) => `
      <div class="flex-item ${item.rarity}">
        <span class="item-badge ${item.rarity}">${item.label}</span>
        <h4>${item.name}</h4>
        <p>${item.detail || item.description}</p>
      </div>
    `).join('')
    : '<p class="hint">Je collectie begint hier. Rol voor je eerste zeldzame item!</p>';
  const score = currentUser.stats.competitionScore || 0;
  const rank = Object.values(db.users)
    .sort((a, b) => (b.stats.competitionScore || 0) - (a.stats.competitionScore || 0) || b.coins - a.coins)
    .findIndex((user) => user.username === currentUser.username) + 1;
  document.getElementById('playerScore').textContent = `${score.toLocaleString()} punten`;
  document.getElementById('playerSubtitle').textContent = rank
    ? `Je staat momenteel #${rank} in de Collector Clash.`
    : 'Je bent de eerste speler in de Collector Clash.';
  document.getElementById('profileTopCount').textContent = entries.length.toLocaleString();
  document.getElementById('profileScoreHighlight').textContent = score.toLocaleString();
  document.getElementById('profileRank').textContent = rank ? `#${rank}` : '#1';
}

function renderLeaderboard() {
  leaderboardList.innerHTML = '';
  const players = Object.values(db.users)
    .sort((a, b) => (b.stats.competitionScore || 0) - (a.stats.competitionScore || 0) || b.coins - a.coins)
    .slice(0, 5);
  if (!players.length) {
    leaderboardList.innerHTML = '<p class="hint">Nog geen spelers geregistreerd.</p>';
    return;
  }
  players.forEach((player, rank) => {
    const item = document.createElement('div');
    item.className = 'leaderboard-item';
    item.innerHTML = `
      <div>
        <strong>${rank + 1}. ${player.username}${player.username === currentUser.username ? ' (jij)' : ''}</strong>
        <small>${(player.stats.competitionScore || 0).toLocaleString()} punten • ${player.coins.toLocaleString()} coins</small>
      </div>
      <div>${rank === 0 ? '🥇' : rank === 1 ? '🥈' : rank === 2 ? '🥉' : ''}</div>
    `;
    leaderboardList.appendChild(item);
  });
}

function renderHistory() {
  rollHistory.innerHTML = '';
  const history = currentUser.rollHistory || [];
  if (!history.length) {
    rollHistory.innerHTML = '<p class="hint">Je hebt nog geen roll history. Start met rollen!</p>';
    return;
  }
  history.forEach((entry) => {
    const card = document.createElement('div');
    card.className = 'history-item';
    card.innerHTML = `
      <h4>${entry.name}</h4>
      <div class="item-meta">
        <small>${entry.rarity}</small>
        <small>${new Date(entry.timestamp).toLocaleString('nl-NL')}</small>
      </div>
      <p>${entry.description}</p>
    `;
    rollHistory.appendChild(card);
  });
}

function renderInventory() {
  inventoryGrid.innerHTML = '';
  const entries = getUserInventoryEntries(currentUser);
  if (!entries.length) {
    inventoryGrid.innerHTML = '<p class="hint">Je hebt nog geen cosmetics. Roll er snel een!</p>';
    return;
  }
  entries.sort((a, b) => a.item.id - b.item.id).forEach(({ item, count }) => {
    const card = document.createElement('div');
    card.className = `inventory-item ${item.rarity}`;
    card.innerHTML = `
      <div style="display:grid; gap:.5rem;">
        <span class="item-badge ${item.rarity}">${item.label}</span>
        <h4>${item.name}</h4>
        <p class="item-detail">${item.detail || item.description}</p>
      </div>
      <div class="item-meta">
        <span>Aantal: ${count}</span>
        <span>ID: ${item.id}</span>
      </div>
    `;
    inventoryGrid.appendChild(card);
  });
}

function renderShop() {
  shopGrid.innerHTML = '';
  shopItems.forEach((offer) => {
    const card = document.createElement('div');
    card.className = 'shop-item';
    const rewardText = offer.type === 'coins'
      ? `+${offer.coins} coins`
      : offer.type === 'bundle'
        ? `${offer.amount} mystery cosmetics`
        : 'Epic of hoger item';
    card.innerHTML = `
      <h4>${offer.title}</h4>
      <p>${offer.desc}</p>
      <div class="item-meta"><span>Betaal: ${offer.price.toLocaleString()} coins</span><span>${rewardText}</span></div>
      <button class="btn btn-primary">${offer.button}</button>
    `;
    card.querySelector('button').addEventListener('click', () => purchaseShopItem(offer));
    shopGrid.appendChild(card);
  });
}

function purchaseShopItem(item) {
  if (!currentUser) return;
  if (currentUser.coins < item.price) {
    alert('Je hebt niet genoeg coins om dit te kopen.');
    return;
  }
  currentUser.coins -= item.price;
  if (item.type === 'coins') {
    currentUser.coins += item.coins;
    alert(`Je hebt ${item.coins.toLocaleString()} extra coins ontvangen!`);
  } else if (item.type === 'cosmetic') {
    const cosmetic = getRandomCosmeticByRarity('epic');
    currentUser.inventory[cosmetic.id] = (currentUser.inventory[cosmetic.id] || 0) + 1;
    alert(`Je ontving een ${cosmetic.label}: ${cosmetic.name}!`);
  } else if (item.type === 'bundle') {
    for (let i = 0; i < item.amount; i += 1) {
      const rarity = pickOne(['rare', 'epic', 'legendary']);
      const cosmetic = getRandomCosmeticByRarity(rarity);
      currentUser.inventory[cosmetic.id] = (currentUser.inventory[cosmetic.id] || 0) + 1;
    }
    alert(`Je ontving ${item.amount} mystery cosmetics!`);
  }
  saveDatabase();
  updateUI();
}

function renderTradeForm() {
  tradeItemSelect.innerHTML = '';
  const entries = getUserInventoryEntries(currentUser).filter((entry) => entry.count > 0);
  if (!entries.length) {
    tradeItemSelect.innerHTML = '<option value="">Geen items beschikbaar</option>';
    createTradeBtn.disabled = true;
    return;
  }
  createTradeBtn.disabled = false;
  entries.sort((a, b) => a.item.id - b.item.id).forEach(({ item, count }) => {
    const option = document.createElement('option');
    option.value = item.id;
    option.textContent = `${item.name} (${item.label}) ×${count}`;
    tradeItemSelect.appendChild(option);
  });
}

function renderTradeOffers() {
  tradeOffersElm.innerHTML = '';
  const offers = db.tradeOffers.slice().reverse();
  if (!offers.length) {
    tradeOffersElm.innerHTML = '<p class="hint">Er zijn nog geen openstaande trade-aanbiedingen.</p>';
    return;
  }
  offers.forEach((offer) => {
    const item = db.cosmetics.find((cosmetic) => cosmetic.id === offer.itemId);
    const card = document.createElement('div');
    card.className = 'trade-card';
    card.innerHTML = `
      <h4>${item ? item.name : 'Onbekend item'}</h4>
      <div class="item-meta">
        <small>${item ? item.label : 'Onbekend'}</small>
        <small>Door ${offer.seller}</small>
      </div>
      <p>${offer.note || 'Geen extra informatie.'}</p>
      <div class="item-meta"><span>Prijs: ${offer.price.toLocaleString()} coins</span><button class="btn btn-primary">Accepteer</button></div>
    `;
    card.querySelector('button').addEventListener('click', () => acceptTradeOffer(offer.id));
    tradeOffersElm.appendChild(card);
  });
}

function createTradeOffer() {
  const itemId = Number(tradeItemSelect.value);
  const price = Number(tradePrice.value);
  const note = tradeNote.value.trim();
  if (!itemId || !price || price < 50) {
    alert('Selecteer een item en geef een prijs van minstens 50 coins op.');
    return;
  }

  if (!currentUser.inventory[itemId] || currentUser.inventory[itemId] < 1) {
    alert('Je hebt dit item niet beschikbaar om te verhandelen.');
    return;
  }

  currentUser.inventory[itemId] -= 1;
  if (currentUser.inventory[itemId] === 0) {
    delete currentUser.inventory[itemId];
  }

  db.tradeOffers.push({
    id: Date.now() + Math.random(),
    seller: currentUser.username,
    itemId,
    price,
    note,
    createdAt: new Date().toISOString(),
  });

  saveDatabase();
  updateUI();
}

function acceptTradeOffer(offerId) {
  const offer = db.tradeOffers.find((entry) => entry.id === offerId);
  if (!offer) return;
  if (offer.seller === currentUser.username) {
    alert('Je kunt je eigen aanbod niet accepteren.');
    return;
  }
  if (currentUser.coins < offer.price) {
    alert('Je hebt niet genoeg coins om dit aanbod te accepteren.');
    return;
  }
  const seller = db.users[offer.seller];
  if (!seller) {
    alert('De verkoper bestaat niet meer.');
    db.tradeOffers = db.tradeOffers.filter((item) => item.id !== offerId);
    saveDatabase();
    updateUI();
    return;
  }

  currentUser.coins -= offer.price;
  seller.coins += offer.price;
  currentUser.inventory[offer.itemId] = (currentUser.inventory[offer.itemId] || 0) + 1;
  db.tradeOffers = db.tradeOffers.filter((item) => item.id !== offerId);

  saveDatabase();
  updateUI();
  alert(`Je hebt een trade geaccepteerd en het item ontvangen!`);
}

function gamble(amount, multiplier, winChance) {
  if (amount <= 0 || amount > currentUser.coins) {
    alert('Voer een geldig inzetbedrag in dat je kunt betalen.');
    return;
  }

  currentUser.coins -= amount;
  const win = Math.random() < winChance;
  if (win) {
    const reward = Math.floor(amount * multiplier);
    currentUser.coins += reward;
    saveDatabase();
    updateUI();
    gambleResult.innerHTML = `<strong class="success">Gewonnen!</strong> Je verdiende ${reward.toLocaleString()} coins.`;
  } else {
    saveDatabase();
    updateUI();
    gambleResult.innerHTML = `<strong class="danger">Verloren.</strong> Je inzet van ${amount.toLocaleString()} coins is weg.`;
  }
}

function renderAdminPanel() {
  if (!currentUser || !currentUser.isAdmin) return;
  adminUsers.innerHTML = '';
  Object.values(db.users).forEach((user) => {
    const playerCard = document.createElement('div');
    playerCard.className = 'trade-card';
    playerCard.innerHTML = `
      <h4>${user.username}${user.isAdmin ? ' (Admin)' : ''}</h4>
      <div class="item-meta"><span>Coins: ${user.coins.toLocaleString()}</span><span>Inventaris: ${Object.keys(user.inventory).length}</span></div>
      <div class="item-meta"><span>Rolls: ${user.stats.rolls || 0}</span><span>Gemaakt: ${new Date(user.createdAt).toLocaleDateString('nl-NL')}</span></div>
    `;
    adminUsers.appendChild(playerCard);
  });

  adminTrades.innerHTML = '';
  if (!db.tradeOffers.length) {
    adminTrades.innerHTML = '<p class="hint">Geen openstaande trade-aanbiedingen.</p>';
    return;
  }
  db.tradeOffers.slice().reverse().forEach((offer) => {
    const item = db.cosmetics.find((cosmetic) => cosmetic.id === offer.itemId);
    const card = document.createElement('div');
    card.className = 'trade-card';
    card.innerHTML = `
      <h4>${item ? item.name : 'Verwijderd item'}</h4>
      <div class="item-meta"><span>Aangeboden door ${offer.seller}</span><span>Prijs ${offer.price.toLocaleString()}</span></div>
      <p>${offer.note || 'Geen notitie'}</p>
    `;
    adminTrades.appendChild(card);
  });
}

function handleLogin(event) {
  event.preventDefault();
  const username = document.getElementById('loginUser').value.trim();
  const password = document.getElementById('loginPass').value.trim();
  if (!username || !password) {
    alert('Vul gebruikersnaam en wachtwoord in.');
    return;
  }
  if (!db.users[username] || db.users[username].password !== password) {
    alert('Ongeldige login. Probeer het opnieuw.');
    return;
  }
  setCurrentUser(username);
  saveDatabase();
  updateUI();
}

function handleRegister(event) {
  event.preventDefault();
  const username = document.getElementById('registerUser').value.trim();
  const password = document.getElementById('registerPass').value.trim();
  if (!username || !password) {
    alert('Vul een gebruikersnaam en wachtwoord in.');
    return;
  }
  if (db.users[username]) {
    alert('Deze gebruikersnaam bestaat al. Kies iets anders.');
    return;
  }
  db.users[username] = {
    username,
    password,
    coins: 1500,
    inventory: {},
    rollHistory: [],
    stats: { rolls: 0, competitionScore: 0 },
    isAdmin: false,
    createdAt: new Date().toISOString(),
  };
  saveDatabase();
  setCurrentUser(username);
  updateUI();
}

function handleLogout() {
  setCurrentUser(null);
  authScreen.classList.remove('hidden');
  dashboard.classList.add('hidden');
}

function initEvents() {
  loginForm.addEventListener('submit', handleLogin);
  registerForm.addEventListener('submit', handleRegister);
  logoutBtn.addEventListener('click', handleLogout);
  rollBtn.addEventListener('click', rollCosmetic);
  createTradeBtn.addEventListener('click', createTradeOffer);
  gambleSafeBtn.addEventListener('click', () => gamble(Number(gambleAmount.value), 1.8, 0.64));
  gambleRiskBtn.addEventListener('click', () => gamble(Number(gambleAmount.value), 5, 0.22));
  tabs.forEach((button) => {
    button.addEventListener('click', () => showTab(button.dataset.tab));
  });
}

function init() {
  initDatabase();
  loadCurrentUser();
  initEvents();
  if (currentUser) {
    updateUI();
  } else {
    authScreen.classList.remove('hidden');
    dashboard.classList.add('hidden');
  }
}

init();
