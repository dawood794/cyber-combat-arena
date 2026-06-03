const express = require('express');
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(__dirname));

// LOOT TABLE: Potential drops when the boss falls
const lootTable = [
    { name: "Monowire Whip", type: "weapon", stat: "+55 ATK", rarity: "legendary", points: 55 },
    { name: "Sandevistan OS", type: "cyberware", stat: "+30 ATK", rarity: "legendary", points: 30 },
    { name: "Titanium Sub-Armor", type: "cyberware", stat: "+20 ATK", rarity: "epic", points: 20 },
    { name: "Plasma Rifle", type: "weapon", stat: "+65 ATK", rarity: "legendary", points: 65 },
];

// STATE ENGINE: Tracks player progress, equipped mods, and the stash
let gameState = {
    playerLevel: 1,
    playerXp: 0,
    playerHp: 100,
    nextId: 4, 
    boss: {
        name: "CYBER-DRAGON v2.6",
        hp: 250,
        maxHp: 250,
        attackPower: 18
    },
    equipped: {
        weapon: null,    
        cyberware: null  
    },
    stash: [
        { id: 1, name: "Thermal Katana", type: "weapon", stat: "+45 ATK", rarity: "legendary", points: 45 },
        { id: 2, name: "Neural Link", type: "cyberware", stat: "+15 ATK", rarity: "epic", points: 15 },
        { id: 3, name: "Rusty Iron Club", type: "weapon", stat: "+5 ATK", rarity: "common", points: 5 }
    ]
};

// GET: Send current state to frontend
app.get('/api/state', (req, res) => {
    res.json(gameState);
});

// POST: Equip an item from stash and swap old item back out
app.post('/api/equip', (req, res) => {
    const { itemId } = req.body;
    const item = gameState.stash.find(i => i.id === itemId);

    if (item) {
        const slot = item.type; 
        if (gameState.equipped[slot]) gameState.stash.push(gameState.equipped[slot]);
        gameState.equipped[slot] = item;
        gameState.stash = gameState.stash.filter(i => i.id !== itemId);
        res.json({ success: true, state: gameState });
    } else {
        res.status(400).json({ success: false });
    }
});

// POST: Process turn damage, reward rolls, and leveling up
app.post('/api/attack', (req, res) => {
    let playerDamage = 10 + (gameState.playerLevel * 2); 
    if (gameState.equipped.weapon) playerDamage += gameState.equipped.weapon.points;
    if (gameState.equipped.cyberware) playerDamage += gameState.equipped.cyberware.points;

    gameState.boss.hp -= playerDamage;
    let battleLog = `💥 You hit ${gameState.boss.name} for ${playerDamage} damage! `;

    // Victory Check
    if (gameState.boss.hp <= 0) {
        gameState.boss.hp = 0;
        gameState.playerXp += 100; 
        
        // Loot Drop Generator
        const randomIndex = Math.floor(Math.random() * lootTable.length);
        const newItem = { id: gameState.nextId++, ...lootTable[randomIndex] };
        gameState.stash.push(newItem);
        
        battleLog += `\n🌟 +100 XP! \n🎁 LOOT DROP: Found [${newItem.name}] in the wreckage!`;

        // Progression Check
        if (gameState.playerXp >= 100) {
            gameState.playerLevel += 1;
            gameState.playerXp = 0;
            gameState.playerHp = 100; 
            battleLog += `\n⚡ LEVEL UP! You are now LEVEL ${gameState.playerLevel}!`;
        }
        return res.json({ success: true, state: gameState, log: battleLog });
    }

    // Boss Counter Attack Turn
    gameState.playerHp -= gameState.boss.attackPower;
    battleLog += `🤖 Boss counters for ${gameState.boss.attackPower} damage!`;
    if (gameState.playerHp <= 0) { gameState.playerHp = 0; battleLog += ` 💀 FLATLINED...`; }

    res.json({ success: true, state: gameState, log: battleLog });
});

// POST: Reset boss metrics and revive player vitals
app.post('/api/reset', (req, res) => {
    gameState.playerHp = 100;
    gameState.boss.hp = gameState.boss.maxHp;
    res.json({ success: true, state: gameState, log: "🔄 System rebooted. HP restored." });
});

// This tells the server to use the cloud's port, or default to 3000 locally
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Combat engine online and listening on port ${PORT}`);
});