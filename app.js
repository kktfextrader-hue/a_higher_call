/* Interactive Web Workbook Logic Controller */

document.addEventListener('DOMContentLoaded', () => {
  // Application State
  let state = {
    currentChapterIndex: 0,
    fontSize: 17, // default px
    theme: 'light',
    userAnswers: {} // tracks quiz selections: { chapterId_questionId: selectedOptionIndex }
  };

  // DOM Elements
  const sidebar = document.getElementById('sidebar');
  const sidebarChapters = document.getElementById('sidebar-chapters');
  const menuToggle = document.getElementById('menu-toggle');
  const themeButtons = document.querySelectorAll('.theme-btn');
  const fontDecrease = document.getElementById('font-decrease');
  const fontIncrease = document.getElementById('font-increase');
  const printBtn = document.getElementById('print-btn');
  
  const pageBadge = document.getElementById('page-badge');
  const pageTitle = document.getElementById('page-title');
  const pageQuote = document.getElementById('page-quote');
  
  const illustrationCard = document.getElementById('illustration-card');
  const illustrationImgContainer = document.getElementById('illustration-img-container');
  const illustrationImg = document.getElementById('illustration-img');
  const sceneText = document.getElementById('scene-text');
  const compText = document.getElementById('comp-text');
  const styleText = document.getElementById('style-text');
  const moodText = document.getElementById('mood-text');
  const paletteText = document.getElementById('palette-text');
  const detailsText = document.getElementById('details-text');
  
  const readingPassage = document.getElementById('reading-passage');
  const audioBtn = document.getElementById('audio-btn');
  
  const quizContainer = document.getElementById('quiz-questions');
  const discussionCorner = document.getElementById('discussion-corner');
  const vocabGrid = document.getElementById('vocab-grid');
  
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');

  // Print Dialog Elements
  const printDialogOverlay = document.getElementById('print-dialog-overlay');
  const cancelPrint = document.getElementById('cancel-print');
  const printCurrentOpt = document.getElementById('print-current-opt');
  const printAllOpt = document.getElementById('print-all-opt');
  const printArea = document.getElementById('print-area');

  // Initializing Sidebar List
  function initSidebar() {
    sidebarChapters.innerHTML = '';
    window.chapters.forEach((chapter, index) => {
      const li = document.createElement('li');
      li.className = `chapter-item ${index === state.currentChapterIndex ? 'active' : ''}`;
      li.dataset.index = index;
      li.innerHTML = `
        <span class="chapter-num">Ch ${chapter.id}</span>
        <span class="chapter-name">${chapter.title}</span>
      `;
      li.addEventListener('click', () => {
        state.currentChapterIndex = index;
        loadChapter();
        updateSidebarActive();
        // Hide sidebar on mobile after selection
        if (window.innerWidth <= 1024) {
          sidebar.classList.remove('active');
        }
      });
      sidebarChapters.appendChild(li);
    });
  }

  function updateSidebarActive() {
    const items = sidebarChapters.querySelectorAll('.chapter-item');
    items.forEach((item, index) => {
      if (index === state.currentChapterIndex) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });
  }

  // Load and Render Selected Chapter
  function loadChapter() {
    const chapter = window.chapters[state.currentChapterIndex];
    if (!chapter) return;

    // Scroll viewer to top
    document.querySelector('.viewer-container').scrollTop = 0;

    // Header Content
    pageBadge.textContent = `PAGE ${chapter.id} OF 25`;
    pageTitle.textContent = chapter.title;
    pageQuote.textContent = chapter.quote;

    // Illustration Suggestions & Generated Images
    sceneText.textContent = chapter.visual.scene;
    compText.textContent = chapter.visual.composition;
    styleText.textContent = chapter.visual.style;
    moodText.textContent = chapter.visual.mood;
    paletteText.textContent = chapter.visual.palette;
    detailsText.textContent = chapter.visual.details;

    // Load actual generated images for key chapters
    if (chapter.id === 1) {
      illustrationImg.src = 'assets/cover.png';
      illustrationImgContainer.style.display = 'block';
    } else if (chapter.id === 15) {
      illustrationImg.src = 'assets/encounter.png';
      illustrationImgContainer.style.display = 'block';
    } else if (chapter.id === 25) {
      illustrationImg.src = 'assets/reunion.png';
      illustrationImgContainer.style.display = 'block';
    } else {
      illustrationImg.src = '';
      illustrationImgContainer.style.display = 'none';
    }

    // Reading Passage (Formatting bold keywords)
    readingPassage.innerHTML = '';
    const passageP = document.createElement('p');
    passageP.innerHTML = chapter.passage;
    readingPassage.appendChild(passageP);
    
    // Adjust font size
    readingPassage.style.fontSize = `${state.fontSize}px`;

    // Make passage keywords clickable for speech synthesis
    const keywords = readingPassage.querySelectorAll('strong');
    keywords.forEach(kw => {
      kw.title = "Click to hear pronunciation";
      kw.addEventListener('click', (e) => {
        e.stopPropagation();
        speakWord(kw.textContent.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,""));
      });
    });

    // Quiz Questions
    quizContainer.innerHTML = '';
    chapter.questions.forEach((qObj, qIdx) => {
      const qBlock = document.createElement('div');
      qBlock.className = 'question-block';
      
      const qText = document.createElement('div');
      qText.className = 'question-text';
      qText.textContent = `${qIdx + 1}. ${qObj.q}`;
      qBlock.appendChild(qText);

      const optionsUl = document.createElement('ul');
      optionsUl.className = 'options-list';

      const key = `${chapter.id}_${qIdx}`;
      const savedSelection = state.userAnswers[key];

      qObj.a.forEach((opt, optIdx) => {
        const optLi = document.createElement('li');
        optLi.className = 'option-item';
        optLi.textContent = opt;

        // Restore saved answer styling if exists
        if (savedSelection !== undefined) {
          if (optIdx === qObj.correct) {
            optLi.classList.add('selected-correct');
          } else if (optIdx === savedSelection) {
            optLi.classList.add('selected-incorrect');
          }
        }

        optLi.addEventListener('click', () => {
          // Prevent re-selection if already answered
          if (state.userAnswers[key] !== undefined) return;

          state.userAnswers[key] = optIdx;

          if (optIdx === qObj.correct) {
            optLi.classList.add('selected-correct');
          } else {
            optLi.classList.add('selected-incorrect');
            // Show the correct answer too
            optionsUl.children[qObj.correct].classList.add('selected-correct');
          }
        });

        optionsUl.appendChild(optLi);
      });

      qBlock.appendChild(optionsUl);
      quizContainer.appendChild(qBlock);
    });

    // Discussion Section
    discussionCorner.innerHTML = `
      <div class="discussion-card">
        <h4>Discussion Question</h4>
        <p>${chapter.discussion}</p>
      </div>
      <div class="discussion-card critical">
        <h4>Critical Thinking</h4>
        <p>${chapter.critical}</p>
      </div>
    `;

    // Vocabulary Section (3D Flip Cards)
    vocabGrid.innerHTML = '';
    chapter.vocabulary.forEach(vocab => {
      const card = document.createElement('div');
      card.className = 'vocab-card';
      card.innerHTML = `
        <div class="vocab-card-inner">
          <div class="vocab-card-front">
            <span class="word">${vocab.word}</span>
            <span class="pos">${vocab.pos}</span>
          </div>
          <div class="vocab-card-back">
            <span class="meaning">${vocab.thai}</span>
          </div>
        </div>
      `;
      card.addEventListener('click', () => {
        card.classList.toggle('flipped');
      });
      vocabGrid.appendChild(card);
    });

    // Page buttons disable control
    prevBtn.disabled = state.currentChapterIndex === 0;
    nextBtn.disabled = state.currentChapterIndex === window.chapters.length - 1;
  }

  // Text-To-Speech Pronunciation Audio Helper
  function speakWord(text) {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // stop any current speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.85; // slightly slower for learners
      window.speechSynthesis.speak(utterance);
    }
  }

  // Read entire passage
  audioBtn.addEventListener('click', () => {
    const chapter = window.chapters[state.currentChapterIndex];
    if (chapter) {
      // Strip html tags from passage text
      const cleanText = readingPassage.innerText;
      speakWord(cleanText);
    }
  });

  // Mobile Menu Drawer Control
  menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('active');
  });

  // Theme Selectors
  themeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      themeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const theme = btn.dataset.theme;
      state.theme = theme;
      document.body.setAttribute('data-theme', theme);
    });
  });

  // Font Size Resizing Controls
  fontIncrease.addEventListener('click', () => {
    if (state.fontSize < 24) {
      state.fontSize += 1;
      readingPassage.style.fontSize = `${state.fontSize}px`;
    }
  });

  fontDecrease.addEventListener('click', () => {
    if (state.fontSize > 14) {
      state.fontSize -= 1;
      readingPassage.style.fontSize = `${state.fontSize}px`;
    }
  });

  // Page Nav Buttons
  prevBtn.addEventListener('click', () => {
    if (state.currentChapterIndex > 0) {
      state.currentChapterIndex--;
      loadChapter();
      updateSidebarActive();
    }
  });

  nextBtn.addEventListener('click', () => {
    if (state.currentChapterIndex < window.chapters.length - 1) {
      state.currentChapterIndex++;
      loadChapter();
      updateSidebarActive();
    }
  });

  // PDF Print Dialog Helpers
  printBtn.addEventListener('click', () => {
    printDialogOverlay.classList.add('active');
  });

  cancelPrint.addEventListener('click', () => {
    printDialogOverlay.classList.remove('active');
  });

  printDialogOverlay.addEventListener('click', (e) => {
    if (e.target === printDialogOverlay) {
      printDialogOverlay.classList.remove('active');
    }
  });

  // Print Current Page Only
  printCurrentOpt.addEventListener('click', () => {
    printDialogOverlay.classList.remove('active');
    
    // Clear printing section
    printArea.innerHTML = '';
    
    // Clone current chapter viewer-content
    const currentClone = document.querySelector('.viewer-content').cloneNode(true);
    // Remove option selections and hidden details for clean print look
    currentClone.querySelectorAll('.option-item').forEach(item => {
      item.classList.remove('selected-correct', 'selected-incorrect');
    });

    // Handle 3D flip card display inside printing layout
    const flashcards = currentClone.querySelectorAll('.vocab-card');
    flashcards.forEach((card, idx) => {
      const vocab = window.chapters[state.currentChapterIndex].vocabulary[idx];
      card.innerHTML = `
        <div style="border: 1px solid #ccc; padding: 10px; margin-bottom: 8px; border-radius: 6px;">
          <strong style="color: #BF7F35; font-size: 14pt;">${vocab.word}</strong> (${vocab.pos})
          <div style="margin-top: 4px; color: #555;">${vocab.thai}</div>
        </div>
      `;
    });
    
    printArea.appendChild(currentClone);
    window.print();
  });

  // Print Full 25-Page Workbook
  printAllOpt.addEventListener('click', () => {
    printDialogOverlay.classList.remove('active');
    printArea.innerHTML = '';

    // Loop through all chapters and build print layout
    window.chapters.forEach((chapter, index) => {
      const chapterWrapper = document.createElement('div');
      chapterWrapper.className = 'chapter-print-wrapper';
      
      // Header
      const headerDiv = document.createElement('div');
      headerDiv.className = 'page-title-section';
      headerDiv.innerHTML = `
        <div class="page-badge">PAGE ${chapter.id} OF 25</div>
        <h1 class="page-title">${chapter.title}</h1>
        <div class="page-quote">${chapter.quote}</div>
      `;
      chapterWrapper.appendChild(headerDiv);

      // Add actual image suggestion note and load local image inside B&W print if available
      const visualDiv = document.createElement('div');
      visualDiv.className = 'illustration-card';
      let imgTag = '';
      if (chapter.id === 1) {
        imgTag = `<div style="text-align:center;margin-bottom:12px;"><img src="assets/cover.png" style="max-width:300px;border-radius:6px;" /></div>`;
      } else if (chapter.id === 15) {
        imgTag = `<div style="text-align:center;margin-bottom:12px;"><img src="assets/encounter.png" style="max-width:300px;border-radius:6px;" /></div>`;
      } else if (chapter.id === 25) {
        imgTag = `<div style="text-align:center;margin-bottom:12px;"><img src="assets/reunion.png" style="max-width:300px;border-radius:6px;" /></div>`;
      }
      visualDiv.innerHTML = `
        ${imgTag}
        <div class="illustration-details">
          <h3>Visual Illustration Suggestion</h3>
          <div style="font-size:12px; line-height: 1.4;">
            <p><strong>Scene:</strong> ${chapter.visual.scene}</p>
            <p><strong>Composition:</strong> ${chapter.visual.composition}</p>
            <p><strong>Art Style & Mood:</strong> ${chapter.visual.style} | ${chapter.visual.mood}</p>
            <p><strong>Palette & Details:</strong> ${chapter.visual.palette} | ${chapter.visual.details}</p>
          </div>
        </div>
      `;
      chapterWrapper.appendChild(visualDiv);

      // Reading Passage
      const readingDiv = document.createElement('div');
      readingDiv.className = 'reading-section';
      readingDiv.innerHTML = `
        <h2>Reading Passage</h2>
        <div class="reading-passage" style="text-align:justify;">
          <p>${chapter.passage}</p>
        </div>
      `;
      chapterWrapper.appendChild(readingDiv);

      // Comprehension Questions
      const quizDiv = document.createElement('div');
      quizDiv.className = 'quiz-section';
      let quizHtml = `<h2>Reading Comprehension Questions</h2>`;
      chapter.questions.forEach((qObj, qIdx) => {
        quizHtml += `
          <div class="question-block" style="margin-bottom: 12px;">
            <div class="question-text" style="font-weight:bold;">${qIdx + 1}. ${qObj.q}</div>
            <ul style="list-style-type:none; padding-left:0; margin-top:6px;">
              ${qObj.a.map(opt => `<li style="padding:6px; border:1px solid #ddd; margin-bottom:4px; border-radius:4px;">[ ] ${opt}</li>`).join('')}
            </ul>
          </div>
        `;
      });
      quizDiv.innerHTML = quizHtml;
      chapterWrapper.appendChild(quizDiv);

      // Discussion Section
      const discDiv = document.createElement('div');
      discDiv.className = 'discussion-section';
      discDiv.innerHTML = `
        <h2>Discussion & Critical Thinking</h2>
        <div class="discussion-card" style="border-left:4px solid #0284C7; padding:10px; margin-bottom:10px; background-color:#f9f9f9;">
          <strong>Discussion:</strong> ${chapter.discussion}
        </div>
        <div class="discussion-card critical" style="border-left:4px solid #D97706; padding:10px; background-color:#f9f9f9;">
          <strong>Critical Thinking:</strong> ${chapter.critical}
        </div>
      `;
      chapterWrapper.appendChild(discDiv);

      // Vocabulary list
      const vocabDiv = document.createElement('div');
      vocabDiv.className = 'vocab-section';
      let vocabHtml = `<h2>Vocabulary You Should Know</h2><div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px;">`;
      chapter.vocabulary.forEach(vocab => {
        vocabHtml += `
          <div style="border: 1px solid #ccc; padding: 10px; border-radius: 6px;">
            <strong style="color: #BF7F35; font-size:13px;">${vocab.word}</strong> (${vocab.pos})
            <div style="color: #555; margin-top:2px;">${vocab.thai}</div>
          </div>
        `;
      });
      vocabHtml += `</div>`;
      vocabDiv.innerHTML = vocabHtml;
      chapterWrapper.appendChild(vocabDiv);

      printArea.appendChild(chapterWrapper);
    });

    window.print();
  });

  // App Initialization
  initSidebar();
  loadChapter();
});
