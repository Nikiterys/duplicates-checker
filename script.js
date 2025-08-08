// Очікуємо, доки вся сторінка завантажиться
document.addEventListener('DOMContentLoaded', () => {

    // Знаходимо ключові елементи на сторінці
    const bulkInput = document.getElementById('bulk-input');
    const processBtn = document.getElementById('process-btn');
    const clearBtn = document.getElementById('clear-btn');
    const contactsListDiv = document.getElementById('contacts-list');
    const totalCountSpan = document.getElementById('total-count');
    const positiveCountSpan = document.getElementById('positive-count');
    const negativeCountSpan = document.getElementById('negative-count');

    // Назви ключів для збереження даних у Local Storage
    const STORAGE_KEY = 'myContacts';
    const LAST_CONTACT_KEY = 'lastProcessedContact';

    /**
     * Завантажує контакти з Local Storage.
     * @returns {Object} Словник з контактами.
     */
    const loadContacts = () => {
        const contactsJSON = localStorage.getItem(STORAGE_KEY);
        try {
            return contactsJSON ? JSON.parse(contactsJSON) : {};
        } catch (e) {
            return {};
        }
    };

    /**
     * Зберігає контакти у Local Storage.
     * @param {Object} contacts - Словник контактів для збереження.
     */
    const saveContacts = (contacts) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
    };

    /**
     * Оновлює лічильники оброблених контактів.
     */
    const updateCounters = () => {
        const contacts = loadContacts();
        const positiveCount = Object.values(contacts).filter(c => c.status === 'positive').length;
        const negativeCount = Object.values(contacts).filter(c => c.status === 'negative').length;
        const totalCount = positiveCount + negativeCount;

        totalCountSpan.textContent = totalCount;
        positiveCountSpan.textContent = positiveCount;
        negativeCountSpan.textContent = negativeCount;
    };

    /**
     * Відображає список контактів на сторінці.
     */
    const displayContacts = (scrollToLast = false) => {
        const contacts = loadContacts();
        contactsListDiv.innerHTML = ''; // Очищуємо поточний список

        const keys = Object.keys(contacts);

        if (keys.length === 0) {
            contactsListDiv.innerHTML = '<p class="placeholder">Ваші контакти з\'являться тут...</p>';
        }

        keys.forEach(key => {
            const contact = contacts[key];
            const contactElement = document.createElement('div');
            contactElement.className = `contact-item ${contact.status}`;
            contactElement.id = `contact-${key}`; // Додаємо унікальний ID

            const keyLabel = key.startsWith('@') ? 'Telegram' : 'Телефон';
            const keyIcon = key.startsWith('@') ? '💬' : '📞';

            const statusDate = contact.statusDate ? new Date(contact.statusDate).toLocaleDateString() : '';

            contactElement.innerHTML = `
                <div>
                    <p><strong class="${key.startsWith('@') ? 'telegram' : 'phone'}">${keyIcon} ${keyLabel}:</strong> ${key}</p>
                    <p><strong>👤 Ім'я:</strong> ${contact.name}</p>
                    <p><strong>📝 Опис:</strong> ${contact.description}</p>
                    ${statusDate ? `<p class="status-date">Оброблено: ${statusDate}</p>` : ''}
                </div>
                <div class="status-controls">
                    <button class="status-btn positive" data-key="${key}" data-status="positive" ${contact.status === 'positive' ? 'disabled' : ''}>+</button>
                    <button class="status-btn negative" data-key="${key}" data-status="negative" ${contact.status === 'negative' ? 'disabled' : ''}>-</button>
                    <button class="status-btn reset" data-key="${key}" data-status="unprocessed" ${contact.status === 'unprocessed' ? 'disabled' : ''}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM12 20C7.59 20 4 16.41 4 12C4 7.59 7.59 4 12 4C16.41 4 20 7.59 20 12C20 16.41 16.41 20 12 20ZM12 7V12L16 14L15.34 15.34L10 12V7H12Z" fill="white"/>
                        </svg>
                    </button>
                </div>
            `;
            contactsListDiv.appendChild(contactElement);
        });

        updateCounters(); // Оновлюємо лічильники при відображенні списку

        // Прокрутка до останнього контакту, якщо це необхідно
        if (scrollToLast) {
            const lastContactKey = localStorage.getItem(LAST_CONTACT_KEY);
            if (lastContactKey) {
                const lastContactElement = document.getElementById(`contact-${lastContactKey}`);
                if (lastContactElement) {
                    lastContactElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    // Додатково можна виділити елемент, наприклад, тимчасовою анімацією
                    lastContactElement.style.boxShadow = '0 0 10px 3px #3498db';
                    setTimeout(() => {
                        lastContactElement.style.boxShadow = 'none';
                    }, 2000);
                }
            }
        }
    };

    /**
     * Обробляє введений текст, знаходить унікальні контакти та додає їх.
     */
    const processInput = () => {
        const existingContacts = loadContacts();
        const text = bulkInput.value;
        const lines = text.split('\n');

        let addedCount = 0;

        lines.forEach(line => {
            if (!line.trim()) return;

            let key = '';
            let name = 'Без імені';
            let description = 'Без опису';

            const telegramMatch = line.match(/@[\w_]{5,}/);
            if (telegramMatch) {
                key = telegramMatch[0];
                const parts = line.split(key);
                name = parts[0].trim().replace(/[,:-]$/, '').trim() || name;
                description = parts[1] ? parts[1].trim().replace(/^[,:-]/, '').trim() : description;
            } else {
                const phoneMatch = line.match(/(\+?[\d\s\-\(\)]{7,})/);
                if (phoneMatch) {
                    key = phoneMatch[0].replace(/\D/g, '');
                    const parts = line.split(phoneMatch[0]);
                    name = parts[0].trim().replace(/[,:-]$/, '').trim() || name;
                    description = parts[1] ? parts[1].trim().replace(/^[,:-]/, '').trim() : description;
                }
            }
            
            if (key && !existingContacts[key]) {
                existingContacts[key] = { name, description, status: 'unprocessed', statusDate: null };
                addedCount++;
            }
        });

        saveContacts(existingContacts);
        displayContacts();
        bulkInput.value = '';
        alert(`✅ Готово! Додано ${addedCount} нових унікальних контактів.`);
    };

    // Прив'язуємо функції до кнопок
    processBtn.addEventListener('click', processInput);
    
    clearBtn.addEventListener('click', () => {
        if (confirm('Ви впевнені, що хочете видалити ВСІ контакти?')) {
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(LAST_CONTACT_KEY); // Також видаляємо ключ останнього контакту
            displayContacts();
            alert('🗑️ Всі контакти видалено.');
        }
    });

    // Делегування подій для кнопок статусу
    contactsListDiv.addEventListener('click', (event) => {
        const target = event.target.closest('.status-btn');
        if (target) {
            const key = target.dataset.key;
            const status = target.dataset.status;
            const contacts = loadContacts();
            
            if (contacts[key]) {
                contacts[key].status = status;
                contacts[key].statusDate = status !== 'unprocessed' ? new Date().toISOString() : null;
                saveContacts(contacts);
                
                // Зберігаємо ключ останнього обробленого контакту
                localStorage.setItem(LAST_CONTACT_KEY, key);

                displayContacts();
            }
        }
    });

    // Завантажуємо та показуємо контакти при першому завантаженні сторінки
    displayContacts(true); // Передаємо 'true', щоб прокрутка спрацювала
});