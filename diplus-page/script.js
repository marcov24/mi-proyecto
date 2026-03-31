
document.addEventListener('DOMContentLoaded', () => {
    const galleryGrid = document.getElementById('gallery-grid');
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('modal-img');
    const closeBtn = document.querySelector('.close-btn');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const modalCaption = document.getElementById('modal-caption');
    const trucksCard = document.getElementById('trucks-card');

    let currentImages = [];
    let currentIndex = 0;

    // List of images in the dist folder
    const images = [
        "ciclos-diario.png",
        "ciclos-mensual.png",
        "consumo-combustible-fecha.png",
        "consumo-combustible.png",
        "consumo-por-periodo.png",
        "dashboard-operador.png",
        "dashboard-truck.png",
        "resumen-temporal.png",
        "resumne-grifo.png",
        "tracking-ciclos.png",
        "tracking-geocercas.png",
        "tracking-histórico.png",
        "tracking-mapa-de-calor.png",
        "tracking.png"
    ];

    const trucksImages = [
        { src: "cat-797f.png", title: "Caterpillar 797F (3D)" },
        { src: "komatsu-930e.png", title: "Komatsu 930E (3D)" },
        { src: "liebherr-t284.png", title: "Liebherr T 284 (3D)" }
    ];

    // Helper to format image names for display
    const formatName = (filename) => {
        return filename
            .replace('.png', '')
            .replace(/-/g, ' ')
            .replace(/\b\w/g, c => c.toUpperCase());
    };

    // Helper to determine category based on filename
    const getCategory = (filename) => {
        if (filename.includes('tracking')) return 'Tracking';
        if (filename.includes('consumo')) return 'Combustible';
        if (filename.includes('ciclo')) return 'Ciclos';
        if (filename.includes('dashboard')) return 'Dashboard';
        return 'General';
    };

    // Render Main Gallery
    images.forEach(img => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="card-image-container">
                <img src="dist/${img}" alt="${formatName(img)}" loading="lazy">
            </div>
            <div class="card-info">
                <div class="card-title">${formatName(img)}</div>
                <div class="card-meta">
                    <span class="badge">${getCategory(img)}</span>
                    <span>PNG</span>
                </div>
            </div>
        `;

        // When clicking a gallery item, we open the modal with the full dashboard list
        // starting at this specific image index.
        const index = images.indexOf(img);
        card.addEventListener('click', () => openGallery(images.map(i => ({ src: i, title: formatName(i) })), index));
        galleryGrid.appendChild(card);
    });

    // Trucks Card Interaction
    if (trucksCard) {
        trucksCard.addEventListener('click', () => {
            openGallery(trucksImages, 0);
        });
    }

    // Modal Logic
    const openGallery = (imageList, startIndex) => {
        currentImages = imageList;
        currentIndex = startIndex;
        updateModalImage();

        modal.style.display = 'flex';
        void modal.offsetWidth; // Trigger reflow
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    };

    const updateModalImage = () => {
        const item = currentImages[currentIndex];
        modalImg.src = `dist/${item.src}`; // Verify path prefix
        modalCaption.textContent = item.title;

        // Hide/Show buttons if single image
        if (currentImages.length <= 1) {
            prevBtn.style.display = 'none';
            nextBtn.style.display = 'none';
        } else {
            prevBtn.style.display = 'block';
            nextBtn.style.display = 'block';
        }
    };

    const nextImage = () => {
        currentIndex = (currentIndex + 1) % currentImages.length;
        updateModalImage();
    };

    const prevImage = () => {
        currentIndex = (currentIndex - 1 + currentImages.length) % currentImages.length;
        updateModalImage();
    };

    const closeModal = () => {
        modal.classList.remove('show');
        setTimeout(() => {
            modal.style.display = 'none';
            modalImg.src = '';
            document.body.style.overflow = '';
        }, 300);
    };

    // Event Listeners
    closeBtn.addEventListener('click', closeModal);
    prevBtn.addEventListener('click', (e) => { e.stopPropagation(); prevImage(); });
    nextBtn.addEventListener('click', (e) => { e.stopPropagation(); nextImage(); });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (!modal.classList.contains('show')) return;

        if (e.key === 'Escape') closeModal();
        if (e.key === 'ArrowRight') nextImage();
        if (e.key === 'ArrowLeft') prevImage();
    });
});
