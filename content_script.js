(async function() { 
    const USERNAME_STORAGE_KEY = 'scrubberUsername';

    function checkAndInjectUI() {
        const primaryColumn = document.querySelector('div[data-testid="primaryColumn"]');
        if (primaryColumn && !document.getElementById('date-scrubber-container')) {
            createScrubberUI();
        }
    }

    setInterval(checkAndInjectUI, 500); 

    async function loadSavedUsername() {
        try {
            const getStorageData = (key) => {
                return new Promise((resolve, reject) => {
                    chrome.storage.local.get([key], (result) => {
                        if (chrome.runtime.lastError) {
                            return reject(chrome.runtime.lastError);
                        }
                        resolve(result[key]);
                    });
                });
            };

            const savedUsername = await getStorageData(USERNAME_STORAGE_KEY);
            const usernameInput = document.getElementById('scrubber-username');

            if (usernameInput && savedUsername) {
                usernameInput.value = savedUsername;
                console.log(`Loaded username from chrome.storage: ${savedUsername}`);
            }
        } catch (error) {
            console.error("Error loading username from storage:", error);
        }
    }

    async function getUsernameFromURL() {
        const pathname = window.location.pathname;
        const usernameInput = document.getElementById('scrubber-username');

        if (!usernameInput) {
             console.error("Error: Could not find username input field.");
             return;
        }

        if (/^\/[a-zA-Z0-9_]{1,15}$/.test(pathname) && !pathname.startsWith('/i/')) {
            const username = pathname.split('/')[1];
            if (username) {
                usernameInput.value = username;
                await new Promise((resolve) => {
                    chrome.storage.local.set({ [USERNAME_STORAGE_KEY]: username }, resolve);
                });
                console.log(`Username saved to chrome.storage: ${username}`);
            }
        } else {
            alert("Please navigate to the user's profile page (e.g., x.com/username) and click this button.");
        }
    }

    async function createScrubberUI() {
        const container = document.createElement('div');
        container.id = 'date-scrubber-container';

        const title = document.createElement('h3');
        title.textContent = 'Jump to Date';
        container.appendChild(title);
        
        const usernameInput = document.createElement('input');
        usernameInput.id = 'scrubber-username';
        usernameInput.type = 'text';
        usernameInput.placeholder = '@username (required)';
        container.appendChild(usernameInput);

        const getUsernameBtn = document.createElement('button');
        getUsernameBtn.id = 'scrubber-get-user-btn';
        getUsernameBtn.textContent = 'Get Username (from URL)';
        getUsernameBtn.onclick = getUsernameFromURL;
        container.appendChild(getUsernameBtn);

        const monthSelect = document.createElement('select');
        monthSelect.id = 'scrubber-month';
        const months = [
            "January", "February", "March", "April", "May", "June",
            "July", "August", "September", "October", "November", "December"
        ];
        months.forEach((month, index) => {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = month;
            monthSelect.appendChild(option);
        });
        container.appendChild(monthSelect);

        const yearInput = document.createElement('input');
        yearInput.id = 'scrubber-year';
        yearInput.type = 'number';
        yearInput.placeholder = 'Year';
        yearInput.min = '2006';
        yearInput.max = new Date().getFullYear();
        yearInput.value = new Date().getFullYear();
        container.appendChild(yearInput);

        const goButton = document.createElement('button');
        goButton.id = 'scrubber-go-btn';
        goButton.textContent = 'Go';
        goButton.onclick = performDateSearch;
        container.appendChild(goButton);

        document.body.appendChild(container);
        await loadSavedUsername(); 
    }

    function performDateSearch() {
        const usernameToSearch = document.getElementById('scrubber-username').value.replace('@', '').trim();
        if (!usernameToSearch) {
            alert("Please enter a username or click 'Get Username (from URL)' first.");
            return;
        }

        const monthIndex = document.getElementById('scrubber-month').value;
        const year = document.getElementById('scrubber-year').value;

        if (!year) {
            alert('Please enter a year.');
            return;
        }

        const month = parseInt(monthIndex) + 1;
        const sinceDate = `${year}-${String(month).padStart(2, '0')}-01`;
        const lastDay = new Date(year, month, 0).getDate();
        const untilDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
        const searchQuery = `(from:${usernameToSearch}) until:${untilDate} since:${sinceDate}`;
        window.location.href = `https://x.com/search?q=${encodeURIComponent(searchQuery)}&src=typed_query`;
    }

})();

