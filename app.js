// app.js

document.addEventListener('DOMContentLoaded', () => {
  // --- State Variables ---
  let currentPageIndex = 1; // 1 to 27
  let isAnimating = false;
  const totalPages = 27;

  // --- DOM Elements ---
  const pageContent = document.getElementById('page-content');
  const pageHeader = document.getElementById('page-header');
  const pageFooter = document.getElementById('page-footer');
  
  const bookContainer = document.getElementById('book-container');
  
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const progressFill = document.getElementById('progress-fill');
  const progressText = document.getElementById('progress-text');
  const progressBar = document.getElementById('progress-bar');
  
  const sidebar = document.getElementById('sidebar');
  const toggleSidebarBtn = document.getElementById('toggle-sidebar');
  const sidebarNavItems = document.querySelectorAll('.nav-item');

  // --- Core Content Display ---
  
  // Retrieve content from the store and clone it to the target element
  function loadPageContent(pageIndex, targetElement) {
    targetElement.innerHTML = '';
    const sourcePage = document.querySelector(`.page-page[data-page="${pageIndex}"]`);
    if (sourcePage) {
      const clone = sourcePage.cloneNode(true);
      targetElement.appendChild(clone);
      
      // Re-trigger Mermaid diagram render if it contains one
      if (clone.querySelector('.mermaid') && window.mermaid) {
        window.mermaid.init(undefined, clone.querySelectorAll('.mermaid'));
      }
    }
  }

  function getPageHeader(pageIndex) {
    if (pageIndex <= 1) return '';
    if (pageIndex === 2) return 'Table of Contents';
    
    // Check chapter headings
    const sourcePage = document.querySelector(`.page-page[data-page="${pageIndex}"]`);
    if (sourcePage && sourcePage.dataset.chapter) {
      return sourcePage.dataset.chapter;
    }
    return 'Bayanihan Web3 Guide';
  }

  // Update headers/footers for a page
  function updatePageMeta(pageIndex, headerEl, footerEl) {
    if (headerEl) {
      headerEl.textContent = getPageHeader(pageIndex);
    }
    if (footerEl) {
      if (pageIndex === 1 || pageIndex === 27) {
        footerEl.textContent = '';
      } else {
        footerEl.textContent = `Page ${pageIndex}`;
      }
    }
  }

  // Render static view
  function renderView() {
    loadPageContent(currentPageIndex, pageContent);
    updatePageMeta(currentPageIndex, pageHeader, pageFooter);
  }

  // --- Animation Engine ---
  
  function transitionPage(targetIndex, direction) {
    if (isAnimating || targetIndex < 1 || targetIndex > totalPages) return;
    isAnimating = true;
    
    const xOut = direction === 'next' ? -40 : 40;
    const xIn = direction === 'next' ? 40 : -40;
    
    // Animate out current content
    gsap.to(pageContent, {
      opacity: 0,
      x: xOut,
      duration: 0.25,
      ease: 'power2.inOut',
      onComplete: () => {
        // Load next content
        currentPageIndex = targetIndex;
        renderView();
        
        // Position next content
        gsap.set(pageContent, { x: xIn });
        
        // Animate in next content
        gsap.to(pageContent, {
          opacity: 1,
          x: 0,
          duration: 0.3,
          ease: 'power2.out',
          onComplete: () => {
            isAnimating = false;
            updateSidebarActiveState();
            updateControls();
          }
        });
      }
    });
  }

  // Flip forward (Next Page)
  function flipNext() {
    if (currentPageIndex >= totalPages) return;
    transitionPage(currentPageIndex + 1, 'next');
  }

  // Flip backward (Previous Page)
  function flipPrev() {
    if (currentPageIndex <= 1) return;
    transitionPage(currentPageIndex - 1, 'prev');
  }

  // Direct Jump to a specific page
  function jumpToPage(pageIndex) {
    if (isAnimating || pageIndex === currentPageIndex || pageIndex < 1 || pageIndex > totalPages) return;
    const direction = pageIndex > currentPageIndex ? 'next' : 'prev';
    transitionPage(pageIndex, direction);
  }

  // --- Controls & UI Updates ---
  
  function updateControls() {
    // Buttons state
    prevBtn.disabled = currentPageIndex <= 1;
    nextBtn.disabled = currentPageIndex >= totalPages;
    
    // Progress calculation
    const pct = Math.round(((currentPageIndex - 1) / (totalPages - 1)) * 100);
    progressFill.style.width = `${pct}%`;
    progressText.textContent = `${pct}%`;
  }

  function updateSidebarActiveState() {
    sidebarNavItems.forEach(item => {
      const pageNum = parseInt(item.dataset.page, 10);
      if (pageNum === currentPageIndex) {
        item.classList.add('active');
        item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else {
        item.classList.remove('active');
      }
    });
  }

  // --- Event Listeners ---
  
  nextBtn.addEventListener('click', flipNext);
  prevBtn.addEventListener('click', flipPrev);
  
  // Progress Bar click navigation
  progressBar.addEventListener('click', (e) => {
    const rect = progressBar.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const ratio = clickX / width;
    
    let targetPage = Math.round(ratio * (totalPages - 1)) + 1;
    if (targetPage < 1) targetPage = 1;
    if (targetPage > totalPages) targetPage = totalPages;
    
    jumpToPage(targetPage);
  });

  // Sidebar navigation click
  sidebarNavItems.forEach(item => {
    item.addEventListener('click', () => {
      const pageIndex = parseInt(item.dataset.page, 10);
      jumpToPage(pageIndex);
      
      // Auto-collapse sidebar on mobile after selection
      if (window.innerWidth <= 768) {
        sidebar.classList.remove('active-mobile');
      }
    });
  });

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'Space') {
      if (e.key === 'Space') e.preventDefault();
      flipNext();
    } else if (e.key === 'ArrowLeft') {
      flipPrev();
    }
  });

  // Sidebar toggler
  toggleSidebarBtn.addEventListener('click', () => {
    if (window.innerWidth <= 768) {
      sidebar.classList.toggle('active-mobile');
    } else {
      sidebar.classList.toggle('collapsed');
      
      // Recalculate container styling dynamically
      const isCollapsed = sidebar.classList.contains('collapsed');
      if (isCollapsed) {
        gsap.to('.book-viewport', { width: '100%', duration: 0.3 });
      } else {
        gsap.to('.book-viewport', { width: 'calc(100% - 320px)', duration: 0.3 });
      }
    }
  });

  // Support table of contents jumps on the TOC page itself
  document.addEventListener('click', (e) => {
    const tocItem = e.target.closest('.toc-item');
    if (tocItem) {
      const pageIndex = parseInt(tocItem.dataset.page, 10);
      jumpToPage(pageIndex);
    }
  });

  // Swipe support for tablets/mobiles
  let touchStartX = 0;
  let touchEndX = 0;
  
  bookContainer.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });

  bookContainer.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
  }, { passive: true });

  function handleSwipe() {
    const threshold = 50;
    if (touchStartX - touchEndX > threshold) {
      flipNext(); // Swiped left -> next page
    } else if (touchEndX - touchStartX > threshold) {
      flipPrev(); // Swiped right -> prev page
    }
  }

  // --- Initialization ---
  
  // Set initial page view
  currentPageIndex = 1; // Start at cover (Page 1)
  renderView();
  
  // Set up UI components & state indicators
  updateSidebarActiveState();
  updateControls();
});
