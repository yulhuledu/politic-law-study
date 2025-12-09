// 학습 상태 관리
let currentCategory = null;
let currentCardIndex = 0;
let currentCards = [];
let isFlipped = false;
let quizQuestions = [];
let currentQuizIndex = 0;
let quizScore = 0;
let answeredQuestions = new Set();

// LocalStorage 키
const STORAGE_KEYS = {
    USER_NAME: 'politicLaw_userName',
    PROGRESS: 'politicLaw_progress',
    BOOKMARKS: 'politicLaw_bookmarks',
    WRONG_ANSWERS: 'politicLaw_wrongAnswers',
    QUIZ_HISTORY: 'politicLaw_quizHistory'
};

// 학습 데이터 로드
function loadProgress() {
    const saved = localStorage.getItem(STORAGE_KEYS.PROGRESS);
    return saved ? JSON.parse(saved) : {};
}

function saveProgress(progress) {
    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(progress));
}

function loadBookmarks() {
    const saved = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
    return saved ? JSON.parse(saved) : [];
}

function saveBookmarks(bookmarks) {
    localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks));
}

function loadWrongAnswers() {
    const saved = localStorage.getItem(STORAGE_KEYS.WRONG_ANSWERS);
    return saved ? JSON.parse(saved) : [];
}

function saveWrongAnswers(wrongAnswers) {
    localStorage.setItem(STORAGE_KEYS.WRONG_ANSWERS, JSON.stringify(wrongAnswers));
}

function loadQuizHistory() {
    const saved = localStorage.getItem(STORAGE_KEYS.QUIZ_HISTORY);
    return saved ? JSON.parse(saved) : [];
}

function saveQuizHistory(history) {
    localStorage.setItem(STORAGE_KEYS.QUIZ_HISTORY, JSON.stringify(history));
}

// 초기화
document.addEventListener('DOMContentLoaded', function() {
    // 사용자 이름 로드
    const userName = localStorage.getItem(STORAGE_KEYS.USER_NAME) || '학습자';
    document.getElementById('userName').textContent = userName;
    
    // 진도율 업데이트
    updateAllProgress();
    
    // 탭 전환
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            switchTab(this.dataset.tab);
        });
    });
    
    // 카테고리 선택
    document.querySelectorAll('.category-card').forEach(card => {
        card.addEventListener('click', function() {
            startStudy(this.dataset.category);
        });
    });
    
    // 플래시카드 뒤집기
    document.getElementById('flashcard').addEventListener('click', flipCard);
    
    // 카드 컨트롤
    document.getElementById('prevCard').addEventListener('click', () => navigateCard(-1));
    document.getElementById('nextCard').addEventListener('click', () => navigateCard(1));
    document.getElementById('knowBtn').addEventListener('click', () => markCard(true));
    document.getElementById('dontKnowBtn').addEventListener('click', () => markCard(false));
    document.getElementById('bookmarkBtn').addEventListener('click', toggleBookmark);
    document.getElementById('backToCategories').addEventListener('click', () => switchTab('categories'));
    
    // 퀴즈
    document.getElementById('startQuizBtn').addEventListener('click', startQuiz);
    document.getElementById('exitQuiz').addEventListener('click', exitQuiz);
    document.getElementById('retryQuiz').addEventListener('click', retryQuiz);
    document.getElementById('backToQuizStart').addEventListener('click', () => {
        document.getElementById('quizResult').style.display = 'none';
        document.getElementById('quizStart').style.display = 'block';
    });
    
    document.querySelectorAll('.choice-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            selectAnswer(parseInt(this.dataset.choice));
        });
    });
    
    // 프로필 모달
    document.getElementById('profileBtn').addEventListener('click', openProfileModal);
    document.querySelector('.close').addEventListener('click', closeProfileModal);
    document.getElementById('saveNameBtn').addEventListener('click', saveUserName);
    document.getElementById('resetProgress').addEventListener('click', resetProgress);
    
    // 모달 외부 클릭
    window.addEventListener('click', function(e) {
        const modal = document.getElementById('profileModal');
        if (e.target === modal) {
            closeProfileModal();
        }
    });
    
    // 복습 탭 업데이트
    updateReviewTab();
});

// 탭 전환
function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    document.getElementById(tabName + 'Tab').classList.add('active');
    
    if (tabName === 'review') {
        updateReviewTab();
    }
}

// 진도율 업데이트
function updateAllProgress() {
    const progress = loadProgress();
    
    Object.keys(studyData).forEach(category => {
        const categoryData = studyData[category];
        const totalCards = categoryData.cards.length;
        const knownCards = progress[category] ? 
            Object.values(progress[category]).filter(status => status === 'known').length : 0;
        
        const percentage = Math.round((knownCards / totalCards) * 100);
        
        const progressBar = document.querySelector(`[data-progress="${category}"]`);
        const progressText = document.querySelector(`[data-progress-text="${category}"]`);
        
        if (progressBar) {
            progressBar.style.width = percentage + '%';
        }
        if (progressText) {
            progressText.textContent = percentage + '%';
        }
    });
}

// 학습 시작
function startStudy(category) {
    currentCategory = category;
    currentCards = studyData[category].cards;
    currentCardIndex = 0;
    
    document.getElementById('studyTitle').textContent = studyData[category].name + ' 학습';
    document.getElementById('totalCards').textContent = currentCards.length;
    
    switchTab('study');
    displayCard();
}

// 카드 표시
function displayCard() {
    if (currentCards.length === 0) return;
    
    const card = currentCards[currentCardIndex];
    document.getElementById('cardTerm').textContent = card.term;
    document.getElementById('cardDefinition').textContent = card.definition;
    document.getElementById('currentCard').textContent = currentCardIndex + 1;
    
    // 플립 상태 초기화
    const flashcard = document.getElementById('flashcard');
    flashcard.classList.remove('flipped');
    isFlipped = false;
    
    // 즐겨찾기 상태 표시
    updateBookmarkButton();
}

// 카드 뒤집기
function flipCard() {
    const flashcard = document.getElementById('flashcard');
    flashcard.classList.toggle('flipped');
    isFlipped = !isFlipped;
}

// 카드 이동
function navigateCard(direction) {
    currentCardIndex += direction;
    
    if (currentCardIndex < 0) {
        currentCardIndex = 0;
    } else if (currentCardIndex >= currentCards.length) {
        currentCardIndex = currentCards.length - 1;
    }
    
    displayCard();
}

// 카드 마킹 (알아요/몰라요)
function markCard(known) {
    const progress = loadProgress();
    
    if (!progress[currentCategory]) {
        progress[currentCategory] = {};
    }
    
    const cardId = currentCards[currentCardIndex].term;
    progress[currentCategory][cardId] = known ? 'known' : 'unknown';
    
    saveProgress(progress);
    updateAllProgress();
    
    // 다음 카드로
    if (currentCardIndex < currentCards.length - 1) {
        navigateCard(1);
    } else {
        alert('모든 카드를 학습했습니다!');
        switchTab('categories');
    }
}

// 즐겨찾기
function toggleBookmark() {
    const bookmarks = loadBookmarks();
    const currentCard = currentCards[currentCardIndex];
    const bookmarkId = `${currentCategory}:${currentCard.term}`;
    
    const index = bookmarks.findIndex(b => b.id === bookmarkId);
    
    if (index === -1) {
        bookmarks.push({
            id: bookmarkId,
            category: currentCategory,
            term: currentCard.term,
            definition: currentCard.definition
        });
        alert('즐겨찾기에 추가했습니다!');
    } else {
        bookmarks.splice(index, 1);
        alert('즐겨찾기에서 제거했습니다!');
    }
    
    saveBookmarks(bookmarks);
    updateBookmarkButton();
    updateReviewTab();
}

function updateBookmarkButton() {
    const bookmarks = loadBookmarks();
    const currentCard = currentCards[currentCardIndex];
    const bookmarkId = `${currentCategory}:${currentCard.term}`;
    const isBookmarked = bookmarks.some(b => b.id === bookmarkId);
    
    const btn = document.getElementById('bookmarkBtn');
    btn.textContent = isBookmarked ? '★ 즐겨찾기 해제' : '☆ 즐겨찾기';
    btn.classList.toggle('bookmarked', isBookmarked);
}

// 퀴즈 시작
function startQuiz() {
    const selectedCategory = document.querySelector('input[name="quizCategory"]:checked').value;
    
    // 문제 생성
    quizQuestions = [];
    if (selectedCategory === 'all') {
        Object.keys(studyData).forEach(category => {
            studyData[category].cards.forEach(card => {
                quizQuestions.push({ ...card, category });
            });
        });
    } else {
        studyData[selectedCategory].cards.forEach(card => {
            quizQuestions.push({ ...card, category: selectedCategory });
        });
    }
    
    // 랜덤 섞기
    quizQuestions = quizQuestions.sort(() => Math.random() - 0.5).slice(0, 10);
    
    currentQuizIndex = 0;
    quizScore = 0;
    answeredQuestions.clear();
    
    document.getElementById('quizStart').style.display = 'none';
    document.getElementById('quizQuestion').style.display = 'block';
    document.getElementById('quizTotal').textContent = quizQuestions.length;
    
    showQuizQuestion();
}

function showQuizQuestion() {
    if (currentQuizIndex >= quizQuestions.length) {
        showQuizResult();
        return;
    }
    
    const question = quizQuestions[currentQuizIndex];
    document.getElementById('quizDefinition').textContent = question.definition;
    document.getElementById('quizCurrent').textContent = currentQuizIndex + 1;
    document.getElementById('quizScore').textContent = quizScore;
    
    // 오답 선택지 생성
    const allCards = [];
    Object.keys(studyData).forEach(category => {
        studyData[category].cards.forEach(card => {
            allCards.push(card);
        });
    });
    
    const wrongChoices = allCards
        .filter(card => card.term !== question.term)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
    
    const choices = [question, ...wrongChoices].sort(() => Math.random() - 0.5);
    
    const choiceBtns = document.querySelectorAll('.choice-btn');
    choices.forEach((choice, index) => {
        choiceBtns[index].textContent = choice.term;
        choiceBtns[index].dataset.correct = choice.term === question.term ? 'true' : 'false';
        choiceBtns[index].disabled = false;
        choiceBtns[index].classList.remove('correct', 'wrong');
    });
    
    document.getElementById('quizFeedback').textContent = '';
}

function selectAnswer(choiceIndex) {
    if (answeredQuestions.has(currentQuizIndex)) return;
    
    const choiceBtns = document.querySelectorAll('.choice-btn');
    const selectedBtn = choiceBtns[choiceIndex];
    const isCorrect = selectedBtn.dataset.correct === 'true';
    
    // 정답 표시
    choiceBtns.forEach(btn => {
        btn.disabled = true;
        if (btn.dataset.correct === 'true') {
            btn.classList.add('correct');
        }
    });
    
    if (!isCorrect) {
        selectedBtn.classList.add('wrong');
        // 틀린 문제 저장
        const wrongAnswers = loadWrongAnswers();
        const question = quizQuestions[currentQuizIndex];
        const wrongId = `${question.category}:${question.term}`;
        if (!wrongAnswers.some(w => w.id === wrongId)) {
            wrongAnswers.push({
                id: wrongId,
                category: question.category,
                term: question.term,
                definition: question.definition
            });
            saveWrongAnswers(wrongAnswers);
        }
    } else {
        quizScore++;
        document.getElementById('quizScore').textContent = quizScore;
    }
    
    answeredQuestions.add(currentQuizIndex);
    
    const feedback = document.getElementById('quizFeedback');
    feedback.textContent = isCorrect ? '✓ 정답입니다!' : '✗ 틀렸습니다.';
    feedback.className = 'quiz-feedback ' + (isCorrect ? 'correct' : 'wrong');
    
    // 다음 문제로
    setTimeout(() => {
        currentQuizIndex++;
        showQuizQuestion();
    }, 1500);
}

function showQuizResult() {
    document.getElementById('quizQuestion').style.display = 'none';
    document.getElementById('quizResult').style.display = 'block';
    
    const percentage = Math.round((quizScore / quizQuestions.length) * 100);
    document.getElementById('finalScore').textContent = percentage + '%';
    
    let message = '';
    if (percentage >= 90) {
        message = '완벽합니다! 🎉';
    } else if (percentage >= 70) {
        message = '잘했습니다! 👍';
    } else if (percentage >= 50) {
        message = '좋아요! 조금만 더 노력해요! 💪';
    } else {
        message = '복습이 필요해요. 다시 한번 학습해보세요! 📚';
    }
    document.getElementById('resultMessage').textContent = message;
    
    // 퀴즈 히스토리 저장
    const history = loadQuizHistory();
    history.push({
        date: new Date().toISOString(),
        score: quizScore,
        total: quizQuestions.length,
        percentage: percentage
    });
    saveQuizHistory(history);
}

function exitQuiz() {
    if (confirm('퀴즈를 종료하시겠습니까?')) {
        document.getElementById('quizQuestion').style.display = 'none';
        document.getElementById('quizStart').style.display = 'block';
        switchTab('quiz');
    }
}

function retryQuiz() {
    document.getElementById('quizResult').style.display = 'none';
    startQuiz();
}

// 복습 탭 업데이트
function updateReviewTab() {
    const bookmarks = loadBookmarks();
    const wrongAnswers = loadWrongAnswers();
    
    document.getElementById('bookmarkedCount').textContent = bookmarks.length;
    document.getElementById('wrongCount').textContent = wrongAnswers.length;
    
    const reviewCardsContainer = document.getElementById('reviewCards');
    reviewCardsContainer.innerHTML = '';
    
    if (bookmarks.length === 0 && wrongAnswers.length === 0) {
        reviewCardsContainer.innerHTML = '<p class="empty-message">아직 즐겨찾기하거나 틀린 카드가 없습니다.</p>';
        return;
    }
    
    // 즐겨찾기 카드
    if (bookmarks.length > 0) {
        const bookmarkSection = document.createElement('div');
        bookmarkSection.innerHTML = '<h3>⭐ 즐겨찾기</h3>';
        bookmarks.forEach(card => {
            const cardEl = createReviewCard(card, 'bookmark');
            bookmarkSection.appendChild(cardEl);
        });
        reviewCardsContainer.appendChild(bookmarkSection);
    }
    
    // 틀린 카드
    if (wrongAnswers.length > 0) {
        const wrongSection = document.createElement('div');
        wrongSection.innerHTML = '<h3>❌ 틀린 문제</h3>';
        wrongAnswers.forEach(card => {
            const cardEl = createReviewCard(card, 'wrong');
            wrongSection.appendChild(cardEl);
        });
        reviewCardsContainer.appendChild(wrongSection);
    }
}

function createReviewCard(card, type) {
    const cardEl = document.createElement('div');
    cardEl.className = 'review-card';
    cardEl.innerHTML = `
        <div class="review-card-header">
            <span class="category-badge">${studyData[card.category].name}</span>
            <button class="remove-btn" data-id="${card.id}" data-type="${type}">✕</button>
        </div>
        <h4>${card.term}</h4>
        <p>${card.definition}</p>
    `;
    
    cardEl.querySelector('.remove-btn').addEventListener('click', function() {
        removeReviewCard(this.dataset.id, this.dataset.type);
    });
    
    return cardEl;
}

function removeReviewCard(id, type) {
    if (type === 'bookmark') {
        const bookmarks = loadBookmarks();
        const filtered = bookmarks.filter(b => b.id !== id);
        saveBookmarks(filtered);
    } else {
        const wrongAnswers = loadWrongAnswers();
        const filtered = wrongAnswers.filter(w => w.id !== id);
        saveWrongAnswers(filtered);
    }
    updateReviewTab();
}

// 프로필 모달
function openProfileModal() {
    const modal = document.getElementById('profileModal');
    modal.style.display = 'block';
    
    // 이름 입력
    const userName = localStorage.getItem(STORAGE_KEYS.USER_NAME) || '';
    document.getElementById('userNameInput').value = userName;
    
    // 통계 업데이트
    updateProfileStats();
}

function closeProfileModal() {
    document.getElementById('profileModal').style.display = 'none';
}

function saveUserName() {
    const name = document.getElementById('userNameInput').value.trim();
    if (name) {
        localStorage.setItem(STORAGE_KEYS.USER_NAME, name);
        document.getElementById('userName').textContent = name;
        alert('이름이 저장되었습니다!');
    }
}

function updateProfileStats() {
    const progress = loadProgress();
    const bookmarks = loadBookmarks();
    const quizHistory = loadQuizHistory();
    
    let totalStudied = 0;
    let totalKnown = 0;
    
    Object.keys(progress).forEach(category => {
        const categoryProgress = progress[category];
        totalStudied += Object.keys(categoryProgress).length;
        totalKnown += Object.values(categoryProgress).filter(status => status === 'known').length;
    });
    
    document.getElementById('totalStudied').textContent = totalStudied;
    document.getElementById('totalKnown').textContent = totalKnown;
    document.getElementById('totalBookmarked').textContent = bookmarks.length;
    document.getElementById('totalQuizzes').textContent = quizHistory.length;
    
    // 카테고리별 진도
    const categoryProgressContainer = document.getElementById('categoryProgress');
    categoryProgressContainer.innerHTML = '';
    
    Object.keys(studyData).forEach(category => {
        const categoryData = studyData[category];
        const totalCards = categoryData.cards.length;
        const knownCards = progress[category] ? 
            Object.values(progress[category]).filter(status => status === 'known').length : 0;
        const percentage = Math.round((knownCards / totalCards) * 100);
        
        const progressItem = document.createElement('div');
        progressItem.className = 'category-progress-item';
        progressItem.innerHTML = `
            <span>${categoryData.name}</span>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${percentage}%"></div>
            </div>
            <span>${percentage}%</span>
        `;
        categoryProgressContainer.appendChild(progressItem);
    });
}

function resetProgress() {
    if (confirm('정말로 모든 학습 기록을 초기화하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
        localStorage.removeItem(STORAGE_KEYS.PROGRESS);
        localStorage.removeItem(STORAGE_KEYS.BOOKMARKS);
        localStorage.removeItem(STORAGE_KEYS.WRONG_ANSWERS);
        localStorage.removeItem(STORAGE_KEYS.QUIZ_HISTORY);
        
        alert('학습 기록이 초기화되었습니다.');
        closeProfileModal();
        updateAllProgress();
        updateReviewTab();
    }
}
