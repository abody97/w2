// هذا الكود يتم تنفيذه بعد تحميل كامل محتوى الصفحة
document.addEventListener('DOMContentLoaded', function() {
    
    // ------------------ الحالة المركزية للتطبيق (State) ------------------
    // هذا المتغير يخزن جميع بيانات التطبيق في الذاكرة
    let state = { 
        employees: [], 
        equipment: [], 
        projects: [], 
        searchTerms: { employees: '', equipment: '', projects: '' }, 
        editingId: null, 
    };

    // ------------------ التخزين المحلي (Local Storage) ------------------
    // وظيفة لحفظ الحالة الحالية في التخزين المحلي للمتصفح
    function saveState() { 
        localStorage.setItem('dashboardData', JSON.stringify(state)); 
    }

    // وظيفة لتحميل الحالة من التخزين المحلي عند فتح التطبيق
    function loadState() { 
        const savedData = localStorage.getItem('dashboardData'); 
        const defaultState = { employees: [], equipment: [], projects: [], searchTerms: { employees: '', equipment: '', projects: '' }, editingId: null }; 
        if (savedData) { 
            try { 
                state = { ...defaultState, ...JSON.parse(savedData) }; 
            } catch(e) { 
                console.error("Error loading state:", e); 
                state = getInitialData(); 
            } 
        } else { 
            state = getInitialData(); 
            saveState(); 
        } 
    }
            
    // ------------------ الوصول لعناصر الصفحة (DOM Elements) ------------------
    const sidebarLinks = document.querySelectorAll('.sidebar-link');
    const contentSections = document.querySelectorAll('.content-section');
    const sidebar = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const appModal = document.getElementById('app-modal');
    const modalContent = document.getElementById('modal-content');
    const importFileInput = document.getElementById('import-file-input');
    const confirmationModal = document.getElementById('confirmation-modal');
    const confirmYesBtn = document.getElementById('confirm-yes-btn');
    const confirmNoBtn = document.getElementById('confirm-no-btn');
    const confirmationMessage = document.getElementById('confirmation-message');
    let confirmCallback = null;

    // ------------------ نوافذ التأكيد والنوافذ المنبثقة ------------------
    function showConfirmationModal(message, onConfirm) { 
        confirmationMessage.textContent = message; 
        confirmCallback = onConfirm; 
        confirmationModal.classList.add('active'); 
    }
    function hideConfirmationModal() { 
        confirmationModal.classList.remove('active'); 
        confirmCallback = null; 
    }
    confirmYesBtn.addEventListener('click', () => { if (confirmCallback) confirmCallback(); hideConfirmationModal(); });
    confirmNoBtn.addEventListener('click', hideConfirmationModal);
    confirmationModal.addEventListener('click', (e) => { if (e.target === confirmationModal) hideConfirmationModal(); });

    sidebarLinks.forEach(link => { link.addEventListener('click', e => { e.preventDefault(); sidebarLinks.forEach(l => l.classList.remove('active')); link.classList.add('active'); const targetId = link.getAttribute('data-target'); contentSections.forEach(s => s.classList.toggle('active', s.id === targetId)); if (window.innerWidth < 1024) sidebar.classList.add('-translate-x-full'); }); });
    sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('-translate-x-full'));

    function openModal(content) { 
        modalContent.innerHTML = content; 
        appModal.classList.add('active'); 
        appModal.addEventListener('click', closeModalOutside); 
    }
    function closeModal() { 
        appModal.classList.remove('active'); 
        appModal.removeEventListener('click', closeModalOutside); 
        state.editingId = null; 
    }
    function closeModalOutside(e) { 
        if (e.target === appModal) closeModal(); 
    }
            
    // ------------------ عرض البيانات (Rendering) ------------------
    function renderAll() {
        renderSection('employees', 'الموظفين', getEmployeesContent);
        renderSection('equipment', 'المعدات', getEquipmentContent);
        renderSection('projects', 'المشاريع', getProjectsContent);
        updateDashboard();
        updateDashboardHeader();
    }

    function renderSection(id, title, contentFn) {
        const section = document.getElementById(id);
        if (!section) return;
        section.innerHTML = `
            <div class="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
                <div><h2 class="text-2xl sm:text-3xl font-bold text-gray-800">${title}</h2></div>
                <div class="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
                    <div class="relative w-full sm:w-64">
                        <input type="search" class="search-input p-2 border rounded-lg w-full pr-8" placeholder="ابحث هنا..." data-type="${id}" value="${state.searchTerms[id] || ''}">
                        <div class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                            <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                        </div>
                    </div>
                    <button class="add-btn bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition flex-shrink-0 flex items-center justify-center gap-2 w-full sm:w-auto" data-type="${id}">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>
                        <span>ضيف جديد</span>
                    </button>
                </div>
            </div>
            <div class="space-y-4" id="${id}-list">${contentFn()}</div>`;
    }
            
    function formatDate(dateString) { if (!dateString || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return '-'; const [year, month, day] = dateString.split('-'); return `${day}/${month}/${year}`; }

    const getEmployeesContent = () => { const term = (state.searchTerms.employees || '').toLowerCase(); const filtered = state.employees.filter(e => e.name?.toLowerCase().includes(term) || e.jobTitle?.toLowerCase().includes(term) || e.idNumber?.includes(term)); return filtered.map(e=>`<div class="bg-white rounded-lg shadow-md p-4 transition hover:shadow-lg space-y-3 border-r-4 border-blue-500"><div class="flex justify-between items-start gap-2"><div class="flex-grow flex items-center gap-3"><div class="bg-blue-100 p-2 rounded-full flex-shrink-0"><svg class="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg></div><div><p class="font-bold text-lg text-gray-800">${e.name||''}</p><p class="text-sm text-gray-500">${e.jobTitle||''}</p></div></div><div class="relative flex-shrink-0"><button class="actions-btn p-2 rounded-full hover:bg-gray-100" data-id="${e.id}" data-type="employees"><svg class="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" data-id="${e.id}" data-type="employees"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path></svg></button><div class="actions-menu hidden" data-menu-id="${e.id}"><a href="#" class="view-btn text-gray-700 hover:bg-gray-100 block px-4 py-2 text-sm" data-type="employees" data-id="${e.id}">عرض التفاصيل</a><a href="#" class="edit-btn text-gray-700 hover:bg-gray-100 block px-4 py-2 text-sm" data-type="employees" data-id="${e.id}">تعديل</a><a href="#" class="delete-btn text-red-600 hover:bg-gray-100 block px-4 py-2 text-sm" data-type="employees" data-id="${e.id}">حذف</a></div></div></div><div class="border-t my-3 pt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm"><div class="info-item"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg><span>${e.phone||'-'}</span></div><div class="info-item"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 012-2h2a2 2 0 012 2v1m-4 0h4"></path></svg><span>${e.idNumber||'-'}</span></div></div></div>`).join('') || `<div class="bg-white rounded-lg shadow p-8 text-center text-gray-500">ما فيه موظفين. ضيف واحد جديد عشان تبدأ.</div>`; };
            const equipmentStatus = { 'يعمل': 'bg-green-500', 'صيانة': 'bg-yellow-500', 'خارج الخدمة': 'bg-red-500' };
            const getEquipmentContent = () => { const term = (state.searchTerms.equipment || '').toLowerCase(); const filtered = state.equipment.filter(eq => eq.name?.toLowerCase().includes(term) || eq.plateNumber?.toLowerCase().includes(term)); return filtered.map(eq=>`<div class="bg-white rounded-lg shadow-md p-4 transition hover:shadow-lg space-y-3 border-r-4 border-green-500"><div class="flex justify-between items-start gap-2"><div class="flex-grow flex items-center gap-3"><div class="bg-green-100 p-2 rounded-full flex-shrink-0"><svg class="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg></div><div><p class="font-bold text-lg text-gray-800">${eq.name||''}</p><p class="text-sm text-gray-500">${eq.model||''}</p></div></div><div class="relative flex-shrink-0"><button class="actions-btn p-2 rounded-full hover:bg-gray-100" data-id="${eq.id}" data-type="equipment"><svg class="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" data-id="${eq.id}" data-type="equipment"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path></svg></button><div class="actions-menu hidden" data-menu-id="${eq.id}"><a href="#" class="view-btn text-gray-700 hover:bg-gray-100 block px-4 py-2 text-sm" data-type="equipment" data-id="${eq.id}">عرض التفاصيل</a><a href="#" class="edit-btn text-gray-700 hover:bg-gray-100 block px-4 py-2 text-sm" data-type="equipment" data-id="${eq.id}">تعديل</a><a href="#" class="maintenance-btn text-gray-700 hover:bg-gray-100 block px-4 py-2 text-sm" data-id="${eq.id}">سجل الصيانة</a><a href="#" class="delete-btn text-red-600 hover:bg-gray-100 block px-4 py-2 text-sm" data-type="equipment" data-id="${eq.id}">حذف</a></div></div></div><div class="border-t my-3 pt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm"><div class="info-item"><svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"></path></svg><span>اللوحة: ${eq.plateNumber||'-'}</span></div><div class="info-item"><svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg><span>الماركة: ${eq.make || '-'}</span></div><div class="info-item"><svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg><span>المالك: ${eq.ownerName||'-'}</span></div></div></div>`).join('') || `<div class="bg-white rounded-lg shadow p-8 text-center text-gray-500">ما فيه معدات تطابق بحثك.</div>`;};
            const projectStatusColors = { 'جاري العمل': 'bg-blue-100 text-blue-800', 'مرحلة التسليم': 'bg-cyan-100 text-cyan-800', 'تخطيط': 'bg-yellow-100 text-yellow-800', 'مكتمل': 'bg-green-100 text-green-800' };
            const getProjectsContent = () => { const term = (state.searchTerms.projects || '').toLowerCase(); const filtered = state.projects.filter(p => p.name?.toLowerCase().includes(term) || p.projectManager?.toLowerCase().includes(term)); return filtered.map(p=>`<div class="bg-white rounded-lg shadow-md p-4 transition hover:shadow-lg space-y-3 border-r-4 ${p.progress == 100 ? 'border-green-500' : 'border-purple-500'}"><div class="flex justify-between items-start gap-2"><div class="flex-grow"><div class="flex justify-between items-start"><p class="font-bold text-lg text-gray-800 flex items-center gap-2">${p.name||''} ${p.progress == 100 ? '<svg class="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path></svg>' : ''}</p><span class="px-2 py-1 text-xs font-semibold rounded-full self-start sm:self-center ${projectStatusColors[p.status]||'bg-gray-100 text-gray-800'}">${p.status||''}</span></div><p class="text-sm text-gray-500 info-item mt-1"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg><span>${p.projectManager||''}</span></p><p class="text-sm text-gray-600 mt-2 truncate">${p.description || 'لا يوجد وصف'}</p></div><div class="relative flex-shrink-0"><button class="actions-btn p-2 rounded-full hover:bg-gray-100" data-id="${p.id}" data-type="projects"><svg class="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" data-id="${p.id}" data-type="projects"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path></svg></button><div class="actions-menu hidden" data-menu-id="${p.id}"><a href="#" class="view-btn text-gray-700 hover:bg-gray-100 block px-4 py-2 text-sm" data-type="projects" data-id="${p.id}">عرض التفاصيل</a><a href="#" class="edit-btn text-gray-700 hover:bg-gray-100 block px-4 py-2 text-sm" data-type="projects" data-id="${p.id}">تعديل</a><a href="#" class="delete-btn text-red-600 hover:bg-gray-100 block px-4 py-2 text-sm" data-type="projects" data-id="${p.id}">حذف</a></div></div></div><div class="mt-3 pt-3 border-t"><label class="text-xs text-gray-500">نسبة الإنجاز</label><div class="progress-bar"><div class="progress-bar-inner" style="width: ${p.progress||0}%">${p.progress||0}%</div></div></div></div>`).join('') || `<div class="bg-white rounded-lg shadow p-8 text-center text-gray-500">ما فيه مشاريع تطابق بحثك.</div>`;};
            
            const getEmployeeForm = (data = {}) => `<h3 class="text-2xl font-bold mb-6">${data.name ? 'تعديل بيانات موظف' : 'ضيف موظف جديد'}</h3>
                <form id="data-form" data-type="employees" class="space-y-6">
                    <fieldset class="border p-4 rounded-lg"><legend class="px-2 font-semibold">معلومات أساسية</legend><div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div><label class="block text-sm font-medium text-gray-700">الاسم الكامل</label><input type="text" name="name" placeholder="اكتب الاسم كامل..." value="${data.name || ''}" class="mt-1 p-2 border rounded-md w-full" required></div>
                        <div><label class="block text-sm font-medium text-gray-700">الجنسية</label><input type="text" name="nationality" placeholder="الجنسية" value="${data.nationality || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    </div></fieldset>
                    <fieldset class="border p-4 rounded-lg"><legend class="px-2 font-semibold">معلومات الوظيفة</legend><div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div><label class="block text-sm font-medium text-gray-700">المسمى الوظيفي</label><input list="jobTitles" name="jobTitle" placeholder="وش وظيفته؟" value="${data.jobTitle || ''}" class="mt-1 p-2 border rounded-md w-full"><datalist id="jobTitles"><option value="مدير مشروع"><option value="مهندس مدني"><option value="مشرف عمال"><option value="مساح"><option value="كهربائي"><option value="سباك"><option value="نجار"><option value="حداد"><option value="سائق"><option value="حارس أمن"></datalist></div>
                        <div><label class="block text-sm font-medium text-gray-700">الراتب</label><input type="number" name="salary" placeholder="الراتب" value="${data.salary || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    </div></fieldset>
                    <fieldset class="border p-4 rounded-lg"><legend class="px-2 font-semibold">معلومات الاتصال والهوية</legend><div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div><label class="block text-sm font-medium text-gray-700">رقم الجوال</label><input type="tel" name="phone" placeholder="رقم الجوال" value="${data.phone || ''}" class="mt-1 p-2 border rounded-md w-full" pattern="05[0-9]{8}" title="لازم يبدأ بـ 05 ويكون 10 أرقام"><p class="validation-hint">الجوال لازم يبدأ بـ 05 ويكون 10 أرقام.</p></div>
                        <div><label class="block text-sm font-medium text-gray-700">رقم الهوية / الإقامة</label><input type="text" name="idNumber" placeholder="رقم الهوية / الإقامة" value="${data.idNumber || ''}" class="mt-1 p-2 border rounded-md w-full" pattern="[0-9]{10}" title="لازم يكون 10 أرقام بالضبط"><p class="validation-hint">رقم الهوية لازم يكون 10 أرقام.</p></div>
                        <div><label class="block text-sm font-medium text-gray-700">رقم التأمين</label><input type="text" name="insuranceNumber" placeholder="رقم التأمين" value="${data.insuranceNumber || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                        <div><label class="block text-sm font-medium text-gray-700">الديانة</label><input type="text" name="religion" placeholder="الديانة" value="${data.religion || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    </div></fieldset>
                     <fieldset class="border p-4 rounded-lg"><legend class="px-2 font-semibold">معلومات العقد</legend><div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div><label class="block text-sm font-medium text-gray-700">تاريخ التوظيف</label><input type="date" name="hireDate" value="${data.hireDate || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                        <div><label class="block text-sm font-medium text-gray-700">تاريخ نهاية العقد</label><input type="date" name="contractEndDate" value="${data.contractEndDate || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    </div></fieldset>
                    <div class="text-left mt-6"><button type="submit" class="bg-blue-600 text-white px-6 py-2 rounded-lg">احفظ التغييرات</button><button type="button" onclick="closeModal()" class="bg-gray-300 px-6 py-2 rounded-lg mr-2">إلغاء</button></div>
                </form>`;
            const getEquipmentForm = (data = {}) => `<h3 class="text-2xl font-bold mb-6">${data.name ? 'تعديل بيانات معدة' : 'ضيف معدة جديدة'}</h3><form id="data-form" data-type="equipment" class="space-y-6">
                <fieldset class="border p-4 rounded-lg"><legend class="px-2 font-semibold">المعلومات الأساسية</legend><div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="block text-sm font-medium text-gray-700">اسم المعدة/المركبة</label><input type="text" name="name" placeholder="مثال: حفار كوماتسو" value="${data.name || ''}" class="mt-1 p-2 border rounded-md w-full" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">اسم المالك</label><input type="text" name="ownerName" placeholder="اسم المالك" value="${data.ownerName || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    <div><label class="block text-sm font-medium text-gray-700">ماركة المركبة</label><input list="makes" name="make" placeholder="مثال: هيونداي" value="${data.make || ''}" class="mt-1 p-2 border rounded-md w-full"><datalist id="makes"><option value="هيونداي"><option value="كاتربيلر"><option value="كوماتسو"><option value="دوسان"><option value="فولفو"></datalist></div>
                    <div><label class="block text-sm font-medium text-gray-700">طراز المركبة (الموديل)</label><input type="text" name="model" placeholder="مثال: حفار بجنازير" value="${data.model || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                </div></fieldset>
                <fieldset class="border p-4 rounded-lg"><legend class="px-2 font-semibold">معلومات التسجيل والملكية</legend><div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div><label class="block text-sm font-medium text-gray-700">رقم اللوحة</label><input type="text" name="plateNumber" placeholder="مثال: 1905 R A A" value="${data.plateNumber || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    <div><label class="block text-sm font-medium text-gray-700">رقم الهيكل</label><input type="text" name="vin" placeholder="رقم الهيكل (VIN)" value="${data.vin || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    <div><label class="block text-sm font-medium text-gray-700">نوع التسجيل</label><select name="registrationType" class="mt-1 p-2 border rounded-md w-full"><option value="">اختر...</option><option value="أشغال عامة" ${data.registrationType === 'أشغال عامة' ? 'selected' : ''}>أشغال عامة</option><option value="نقل خاص" ${data.registrationType === 'نقل خاص' ? 'selected' : ''}>نقل خاص</option><option value="نقل عام" ${data.registrationType === 'نقل عام' ? 'selected' : ''}>نقل عام</option><option value="خصوصي" ${data.registrationType === 'خصوصي' ? 'selected' : ''}>خصوصي</option></select></div>
                    <div><label class="block text-sm font-medium text-gray-700">سنة الصنع</label><input type="number" name="year" placeholder="مثال: 2022" value="${data.year || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    <div><label class="block text-sm font-medium text-gray-700">اللون</label><input type="text" name="color" placeholder="مثال: أصفر" value="${data.color || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    <div><label class="block text-sm font-medium text-gray-700">الوزن (كجم)</label><input type="number" name="weight" placeholder="الوزن بالكيلوجرام" value="${data.weight || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                </div></fieldset>
                <fieldset class="border p-4 rounded-lg"><legend class="px-2 font-semibold">معلومات التشغيل</legend><div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="block text-sm font-medium text-gray-700">الحالة التشغيلية</label><select name="status" class="mt-1 p-2 border rounded-md w-full"><option disabled ${!data.status ? 'selected' : ''}>اختر...</option><option value="يعمل" ${data.status === 'يعمل' ? 'selected' : ''}>يعمل</option><option value="صيانة" ${data.status === 'صيانة' ? 'selected' : ''}>صيانة</option><option value="خارج الخدمة" ${data.status === 'خارج الخدمة' ? 'selected' : ''}>خارج الخدمة</option></select></div>
                    <div><label class="block text-sm font-medium text-gray-700">الممشاء / ساعات التشغيل</label><input type="number" name="mileage" placeholder="الممشاء / ساعات التشغيل" value="${data.mileage || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                </div></fieldset>
                <div class="text-left mt-6"><button type="submit" class="bg-blue-600 text-white px-6 py-2 rounded-lg">احفظ التغييرات</button><button type="button" onclick="closeModal()" class="bg-gray-300 px-6 py-2 rounded-lg mr-2">إلغاء</button></div></form>`;
            const getProjectForm = (data = {}) => `<div class="flex flex-col"><div class="flex justify-between items-center mb-4"><h3 class="text-2xl font-bold">${data.name ? 'تعديل بيانات مشروع' : 'ضيف مشروع جديد'}</h3><button type="button" onclick="closeModal()" class="text-gray-400 hover:text-gray-600 p-2 text-2xl">&times;</button></div><div class="space-y-4"><form id="data-form" data-type="projects" class="space-y-6">
                <fieldset class="border p-4 rounded-lg"><legend class="px-2 font-semibold">معلومات المشروع الأساسية</legend><div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="md:col-span-2"><label class="block text-sm font-medium text-gray-700">اسم المشروع</label><input type="text" id="projectName" name="name" placeholder="اسم المشروع" value="${data.name || ''}" class="mt-1 p-2 border rounded-md w-full" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">مدير المشروع</label><input type="text" name="projectManager" placeholder="من مدير المشروع؟" value="${data.projectManager || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    <div><label class="block text-sm font-medium text-gray-700">الميزانية</label><input type="number" name="budget" placeholder="كم الميزانية؟" value="${data.budget || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    <div><label class="block text-sm font-medium text-gray-700">حالة المشروع</label><select name="status" class="mt-1 p-2 border rounded-md w-full"><option selected disabled>وش حالة المشروع؟</option>${['تخطيط', 'جاري العمل', 'مرحلة التسليم', 'مكتمل'].map(s=>`<option value="${s}" ${data.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
                </div></fieldset>
                <fieldset class="border p-4 rounded-lg"><legend class="px-2 font-semibold">التواريخ والتقدم</legend><div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="block text-sm font-medium text-gray-700">تاريخ البداية</label><input type="date" name="startDate" value="${data.startDate || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    <div><label class="block text-sm font-medium text-gray-700">النهاية المتوقعة</label><input type="date" name="endDate" value="${data.endDate || ''}" class="mt-1 p-2 border rounded-md w-full"></div>
                    <div class="md:col-span-2"><label class="block text-sm font-medium text-gray-700">نسبة الإنجاز: <span id="progress-value">${data.progress || 0}%</span></label><input type="range" name="progress" min="0" max="100" value="${data.progress || 0}" class="w-full mt-1" oninput="document.getElementById('progress-value').textContent = this.value + '%'"></div>
                </div></fieldset>
                 <fieldset class="border p-4 rounded-lg"><legend class="px-2 font-semibold">الوصف</legend>
                    <div><label class="block text-sm font-medium text-gray-700">شرح للمشروع</label><textarea name="description" placeholder="اكتب شرح بسيط عن المشروع" class="w-full p-2 border rounded h-24 mt-1">${data.description || ''}</textarea></div>
                </fieldset>
            <div class="text-left mt-6"><button type="submit" class="bg-blue-600 text-white px-6 py-2 rounded-lg">احفظ التفاصيل</button></div></form></div></div>`;
            const getProjectViewModal = (data = {}) => `<div class="flex flex-col space-y-4"><div class="flex justify-between items-start"><div><h3 class="text-2xl font-bold text-gray-800">${data.name||''}</h3><span class="mt-1 px-2 py-1 text-xs font-semibold rounded-full ${projectStatusColors[data.status]||'bg-gray-100 text-gray-800'}">${data.status||''}</span></div><button type="button" onclick="closeModal()" class="text-gray-400 hover:text-gray-600 p-2 text-2xl">&times;</button></div><div class="border-t pt-4"><h4 class="font-semibold text-gray-600 mb-2">التفاصيل الأساسية</h4><div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm"><p><strong class="text-gray-500">مدير المشروع:</strong> ${data.projectManager||'-'}</p><p><strong class="text-gray-500">الميزانية:</strong> ${data.budget?parseInt(data.budget).toLocaleString()+' SAR':'-'}</p></div></div><div class="border-t pt-4"><h4 class="font-semibold text-gray-600 mb-2">التواريخ والتقدم</h4><div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-4"><p><strong class="text-gray-500">تاريخ البداية:</strong> ${formatDate(data.startDate)}</p><p><strong class="text-gray-500">النهاية المتوقعة:</strong> ${formatDate(data.endDate)}</p></div><label class="text-xs text-gray-500">نسبة الإنجاز</label><div class="progress-bar mt-1"><div class="progress-bar-inner" style="width: ${data.progress||0}%">${data.progress||0}%</div></div></div><div class="border-t pt-4"><h4 class="font-semibold text-gray-600 mb-2">وصف المشروع</h4><p class="text-gray-700 text-sm whitespace-pre-wrap">${data.description||'لا يوجد وصف للمشروع.'}</p></div><div class="text-left mt-6 pt-4 border-t"><button class="edit-from-view-btn bg-blue-600 text-white px-6 py-2 rounded-lg" data-type="projects" data-id="${data.id}">تعديل المشروع</button><button type="button" onclick="closeModal()" class="bg-gray-300 px-6 py-2 rounded-lg mr-2">إغلاق</button></div></div>`;
            const getEmployeeViewModal = (data = {}) => `<div class="flex flex-col space-y-4"><div class="flex justify-between items-start"><div><h3 class="text-2xl font-bold text-gray-800">${data.name||''}</h3><p class="text-gray-500">${data.jobTitle||''}</p></div><button type="button" onclick="closeModal()" class="text-gray-400 hover:text-gray-600 p-2 text-2xl">&times;</button></div><div class="border-t pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm"><p><strong class="text-gray-500">رقم الهوية/الإقامة:</strong> ${data.idNumber||'-'}</p><p><strong class="text-gray-500">الجوال:</strong> ${data.phone||'-'}</p><p><strong class="text-gray-500">الجنسية:</strong> ${data.nationality||'-'}</p><p><strong class="text-gray-500">الراتب:</strong> ${data.salary?parseInt(data.salary).toLocaleString()+' SAR':'-'}</p><p><strong class="text-gray-500">تاريخ التوظيف:</strong> ${formatDate(data.hireDate)}</p><p><strong class="text-gray-500">نهاية العقد:</strong> ${formatDate(data.contractEndDate)}</p><p><strong class="text-gray-500">رقم التأمين:</strong> ${data.insuranceNumber||'-'}</p><p><strong class="text-gray-500">الديانة:</strong> ${data.religion||'-'}</p></div><div class="text-left mt-6 pt-4 border-t"><button class="edit-from-view-btn bg-blue-600 text-white px-6 py-2 rounded-lg" data-type="employees" data-id="${data.id}">تعديل الموظف</button><button type="button" onclick="closeModal()" class="bg-gray-300 px-6 py-2 rounded-lg mr-2">إغلاق</button></div></div>`;
            const getEquipmentViewModal = (data = {}) => `<div class="flex flex-col space-y-4"><div class="flex justify-between items-start"><div><h3 class="text-2xl font-bold text-gray-800">${data.name||''}</h3><p class="text-gray-500">${data.model||''}</p></div><button type="button" onclick="closeModal()" class="text-gray-400 hover:text-gray-600 p-2 text-2xl">&times;</button></div><div class="border-t pt-4"><h4 class="font-semibold text-gray-600 mb-2">معلومات المركبة والملكية</h4><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm"><p><strong class="text-gray-500">المالك:</strong> ${data.ownerName||'-'}</p><p><strong class="text-gray-500">الماركة:</strong> ${data.make||'-'}</p><p><strong class="text-gray-500">سنة الصنع:</strong> ${data.year||'-'}</p><p><strong class="text-gray-500">اللون:</strong> ${data.color||'-'}</p><p><strong class="text-gray-500">رقم اللوحة:</strong> ${data.plateNumber||'-'}</p><p><strong class="text-gray-500">رقم الهيكل:</strong> ${data.vin||'-'}</p><p><strong class="text-gray-500">نوع التسجيل:</strong> ${data.registrationType||'-'}</p></div></div><div class="border-t pt-4"><h4 class="font-semibold text-gray-600 mb-2">معلومات التشغيل</h4><div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm"><p><strong class="text-gray-500">الحالة التشغيلية:</strong> ${data.status||'-'}</p><p><strong class="text-gray-500">الممشاء/ساعات العمل:</strong> ${data.mileage?data.mileage.toLocaleString():'-'}</p><p><strong class="text-gray-500">الوزن (كجم):</strong> ${data.weight?data.weight.toLocaleString():'-'}</p></div></div><div class="text-left mt-6 pt-4 border-t"><button class="edit-from-view-btn bg-blue-600 text-white px-6 py-2 rounded-lg" data-type="equipment" data-id="${data.id}">تعديل المعدة</button><button type="button" onclick="closeModal()" class="bg-gray-300 px-6 py-2 rounded-lg mr-2">إغلاق</button></div></div>`;

            const employeeHeaders = { id: 'المعرف', name: 'الاسم الكامل', jobTitle: 'المسمى الوظيفي', idNumber: 'رقم الهوية/الإقامة', phone: 'الجوال', nationality: 'الجنسية', salary: 'الراتب', religion: 'الديانة', insuranceNumber: 'رقم التأمين', hireDate: 'تاريخ التوظيف', contractEndDate: 'نهاية العقد' };
            const equipmentHeaders = { id: 'المعرف', name: 'اسم المعدة', ownerName: 'اسم المالك', make: 'الماركة', model: 'الطراز', year: 'سنة الصنع', color: 'اللون', plateNumber: 'رقم اللوحة', vin: 'رقم الهيكل', registrationType: 'نوع التسجيل', weight: 'الوزن', status: 'الحالة التشغيلية', mileage: 'الممشاء/ساعات التشغيل' };
            const projectHeaders = { id: 'المعرف', name: 'اسم المشروع', projectManager: 'مدير المشروع', budget: 'الميزانية', status: 'الحالة', progress: 'نسبة الإنجاز', startDate: 'تاريخ البدء', endDate: 'تاريخ الانتهاء', description: 'الوصف' };
            
            function exportData() {
                try {
                    const wb = XLSX.utils.book_new(); const date = new Date().toISOString().split('T')[0]; const fileName = `walaa-almustaqbal-data-${date}.xlsx`;
                    const summaryData = [["ملخص البيانات العام"], [], ["المؤشر", "العدد"], ["إجمالي الموظفين", state.employees.length], ["إجمالي المعدات", state.equipment.length], ["المشاريع الحالية", state.projects.length], [], ["قائمة المشاريع الحالية"]];
                    const projectsSummary = state.projects.map(p => ({ "اسم المشروع": p.name, "مدير المشروع": p.projectManager, "الحالة": p.status, "الميزانية": p.budget ? parseInt(p.budget) : '-', "نسبة الإنجاز": p.progress ? `${p.progress}%` : '0%' }));
                    const ws_dashboard = XLSX.utils.aoa_to_sheet(summaryData);
                    XLSX.utils.sheet_add_json(ws_dashboard, projectsSummary, { origin: 'A9', skipHeader: false });
                    ws_dashboard['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }];
                    const titleStyle = { font: { name: 'Tajawal', sz: 16, bold: true }, alignment: { horizontal: 'center' }};
                    const headerStyle = { font: { name: 'Tajawal', sz: 12, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "1F4E78" } } };
                    ws_dashboard['A1'].s = titleStyle;
                    ['A3', 'B3'].forEach(key => { if(ws_dashboard[key]) ws_dashboard[key].s = headerStyle; });
                    if(summaryData[7]) ws_dashboard['A8'].s = titleStyle;
                    if (projectsSummary.length > 0 && projectsSummary[0]) { Object.keys(projectsSummary[0]).forEach((key, i) => { const cellRef = XLSX.utils.encode_cell({c:i, r:8}); if (ws_dashboard[cellRef]) ws_dashboard[cellRef].s = headerStyle; }); }
                    if (projectsSummary.length > 0 && projectsSummary[0]) { const projectColWidths = Object.keys(projectsSummary[0]).map(key => ({wch: Math.max(key.length, ...projectsSummary.map(row => (row[key] ? String(row[key]).length : 0))) + 5})); ws_dashboard['!cols'] = projectColWidths; } else { ws_dashboard['!cols'] = [{wch: 20}, {wch: 15}]; }
                    XLSX.utils.book_append_sheet(wb, ws_dashboard, "الداش بورد");
                    const createStyledSheet = (data, headerMapping, sheetName) => { const dataForSheet = data.map((row, index) => { const newRow = { 'م': index + 1 }; for (const key in headerMapping) { if(key !== 'id') { const header = headerMapping[key]; newRow[header] = row[key] ?? ''; } } return newRow; }); const ws = XLSX.utils.json_to_sheet(dataForSheet); const headerStyle = { font: { name: 'Tajawal', sz: 12, bold: true, color: { rgb: "FFFFFF" } }, fill: { fgColor: { rgb: "1F4E78" } }, alignment: { horizontal: "center", vertical: "center" }, border: { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } } }; const evenRowStyle = { font: { name: 'Tajawal', sz: 11 }, fill: { fgColor: { rgb: "DDEBF7" } }, border: { top: { style: "thin", color: { rgb: "BDD7EE" } }, bottom: { style: "thin", color: { rgb: "BDD7EE" } }, left: { style: "thin", color: { rgb: "BDD7EE" } }, right: { style: "thin", color: { rgb: "BDD7EE" } } }}; const oddRowStyle = { font: { name: 'Tajawal', sz: 11 }, border: { top: { style: "thin", color: { rgb: "BDD7EE" } }, bottom: { style: "thin", color: { rgb: "BDD7EE" } }, left: { style: "thin", color: { rgb: "BDD7EE" } }, right: { style: "thin", color: { rgb: "BDD7EE" } } }}; if (dataForSheet.length > 0 && dataForSheet[0]) { const columnWidths = Object.keys(dataForSheet[0]).map(header => ({ wch: Math.max(header.length, ...dataForSheet.map(row => (row[header] ? String(row[header]).length : 0))) + 5 })); ws['!cols'] = columnWidths; } const range = XLSX.utils.decode_range(ws['!ref']); for (let R = range.s.r; R <= range.e.r; ++R) { for (let C = range.s.c; C <= range.e.c; ++C) { const cell_ref = XLSX.utils.encode_cell({ c: C, r: R }); if (!ws[cell_ref]) continue; if(R === 0) { ws[cell_ref].s = headerStyle; } else { ws[cell_ref].s = (R % 2 === 0) ? evenRowStyle : oddRowStyle; if(typeof ws[cell_ref].v === 'number') { ws[cell_ref].t = 'n'; } } } } XLSX.utils.book_append_sheet(wb, ws, sheetName); };
                    createStyledSheet(state.employees, employeeHeaders, "الموظفين"); createStyledSheet(state.equipment, equipmentHeaders, "المعدات"); createStyledSheet(state.projects, projectHeaders, "المشاريع");
                    XLSX.writeFile(wb, fileName);
                } catch (error) {
                    console.error("Export failed:", error);
                    alert("عذراً، حدث خطأ أثناء تحميل البيانات.");
                }
            }
            function importData(event) {
                const file = event.target.files[0]; if (!file) return; const reader = new FileReader();
                reader.onload = (e) => {
                    try {
                        const data = new Uint8Array(e.target.result); const workbook = XLSX.read(data, { type: 'array' }); const newState = { ...state, employees: [], equipment: [], projects: [] };
                        const reverseHeaders = (headers) => Object.fromEntries(Object.entries(headers).map(([k, v]) => [v, k]));
                        const mapSheetData = (sheetData, reverseMap) => sheetData.map(row => { const newRow = {}; for (const key in row) { if (reverseMap[key]) { newRow[reverseMap[key]] = row[key]; } } if (!newRow.id) { newRow.id = Date.now().toString() + Math.random().toString(16).slice(2); } else { newRow.id = String(newRow.id); } return newRow; });
                        if (!workbook.Sheets["الموظفين"] || !workbook.Sheets["المعدات"] || !workbook.Sheets["المشاريع"]) throw new Error("الملف ناقص بعض أوراق العمل الضرورية (الموظفين, المعدات, المشاريع).");
                        newState.employees = mapSheetData(XLSX.utils.sheet_to_json(workbook.Sheets["الموظفين"]), reverseHeaders(employeeHeaders));
                        newState.equipment = mapSheetData(XLSX.utils.sheet_to_json(workbook.Sheets["المعدات"]), reverseHeaders(equipmentHeaders));
                        newState.projects = mapSheetData(XLSX.utils.sheet_to_json(workbook.Sheets["المشاريع"]), reverseHeaders(projectHeaders));
                        showConfirmationModal("متأكد تبي تستبدل البيانات الحالية؟", () => { state = newState; saveState(); renderAll(); openModal(`<div class="text-center"><h3 class="text-2xl font-bold text-green-600 mb-4">تمام</h3><p>تم رفع البيانات بنجاح.</p><button onclick="closeModal()" class="mt-6 bg-blue-600 text-white px-6 py-2 rounded-lg">حسناً</button></div>`); });
                    } catch (error) { openModal(`<div class="text-center"><h3 class="text-2xl font-bold text-red-600 mb-4">خطأ</h3><p>فشل رفع الملف: ${error.message}</p><button onclick="closeModal()" class="mt-6 bg-gray-300 px-6 py-2 rounded-lg">إغلاق</button></div>`); } finally { importFileInput.value = ''; }
                }; reader.onerror = () => { openModal(`<div class="text-center"><h3 class="text-2xl font-bold text-red-600 mb-4">خطأ</h3><p>ما قدرنا نقرأ الملف.</p><button onclick="closeModal()" class="mt-6 bg-gray-300 px-6 py-2 rounded-lg">إغلاق</button></div>`); importFileInput.value = ''; }; reader.readAsArrayBuffer(file);
            }

            importFileInput.addEventListener('change', importData);
            document.body.addEventListener('input', e => { if (e.target.matches('.search-input')) { const type = e.target.dataset.type; state.searchTerms[type] = e.target.value; const contentFn = { employees: getEmployeesContent, equipment: getEquipmentContent, projects: getProjectsContent }[type]; if (contentFn) { document.getElementById(`${type}-list`).innerHTML = contentFn(); } } });
            document.body.addEventListener('click', (e) => {
                const target = e.target.closest('button, a');
                if (!target || !target.matches('.actions-btn')) { document.querySelectorAll('.actions-menu').forEach(m => m.classList.add('hidden')); }
                if (!target) return;
                if (target.matches('.actions-btn')) { const menu = target.nextElementSibling; const isHidden = menu.classList.contains('hidden'); document.querySelectorAll('.actions-menu').forEach(m => m.classList.add('hidden')); if(isHidden) menu.classList.remove('hidden'); }
                const { type, id } = target.dataset;
                if(target.matches('.view-btn')) { const data = state[type].find(item => item.id === id); if(data) { if (type === 'employees') openModal(getEmployeeViewModal(data)); if (type === 'equipment') openModal(getEquipmentViewModal(data)); if (type === 'projects') openModal(getProjectViewModal(data)); } }
                if(target.matches('.edit-from-view-btn')) { const data = state[type].find(item => item.id === id); if (data) { state.editingId = id; if (type === 'employees') openModal(getEmployeeForm(data)); if (type === 'equipment') openModal(getEquipmentForm(data)); if (type === 'projects') openModal(getProjectForm(data)); } }
                if (target.matches('.add-btn')) { state.editingId = null; if (type === 'employees') openModal(getEmployeeForm()); if (type === 'equipment') openModal(getEquipmentForm()); if (type === 'projects') openModal(getProjectForm({})); }
                if (target.matches('.edit-btn')) { const data = state[type].find(item => item.id === id); if (data) { state.editingId = id; if (type === 'employees') openModal(getEmployeeForm(data)); if (type === 'equipment') openModal(getEquipmentForm(data)); if (type === 'projects') openModal(getProjectForm(data)); } }
                if (target.matches('.delete-btn')) { const item = state[type].find(i => i.id === id); showConfirmationModal(`متأكد تبي تحذف "${item?.name || 'هذا العنصر'}"؟`, () => { state[type] = state[type].filter(i => i.id !== id); saveState(); renderAll(); }); }
                if (target.matches('.maintenance-btn')) {
                    const eq = state.equipment.find(item => item.id === id); if (!eq) return;
                    const renderHistory = (logs) => (!logs || logs.length === 0) ? '<p class="text-gray-500 text-center p-4">ما فيه سجلات.</p>' : [...logs].reverse().map(log => `<div class="border-b p-2 last:border-b-0"><p class="font-semibold text-sm text-gray-800">${formatDate(log.date)}</p><p class="text-gray-600 whitespace-pre-wrap text-sm">${log.note}</p></div>`).join('');
                    openModal(`<h3 class="text-2xl font-bold mb-4">سجل صيانة لـ ${eq.name}</h3><div class="mb-4"><h4 class="text-lg font-semibold text-gray-700 mb-2">السجل الحالي</h4><div id="maintenance-history" class="bg-gray-50 rounded-lg border max-h-48 overflow-y-auto">${renderHistory(eq.maintenanceLog)}</div></div><div class="mb-6"><h4 class="text-lg font-semibold text-gray-700 mb-2">ضيف سجل جديد</h4><textarea id="manual-maintenance-note" class="w-full p-2 border rounded" placeholder="اكتب ملاحظات الصيانة هنا..."></textarea><button id="save-manual-note-btn" class="mt-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">احفظ الملاحظة</button></div>`);
                    const saveMaintenanceLog = (newLog) => { if (!eq.maintenanceLog) eq.maintenanceLog = []; eq.maintenanceLog.push(newLog); saveState(); document.getElementById('maintenance-history').innerHTML = renderHistory(eq.maintenanceLog); };
                    document.getElementById('save-manual-note-btn').onclick = () => { const note = document.getElementById('manual-maintenance-note'); if (note.value.trim()) { saveMaintenanceLog({ date: new Date().toISOString().split('T')[0], note: note.value.trim() }); note.value = ''; } };
                }
                if (target.id === 'export-data-btn') exportData();
                if (target.id === 'import-data-btn') importFileInput.click();
            });
            appModal.addEventListener('submit', (e) => { 
                e.preventDefault(); 
                const form = e.target; 
                if (form.id === 'data-form') {
                    const type = form.dataset.type;
                    let isValid = true;
                    if(type === 'employees') {
                        const idInput = form.querySelector('[name="idNumber"]');
                        const phoneInput = form.querySelector('[name="phone"]');
                        const idHint = idInput.nextElementSibling;
                        const phoneHint = phoneInput.nextElementSibling;
                        idHint.style.display = 'none'; phoneHint.style.display = 'none';
                        idInput.classList.remove('border-red-500'); phoneInput.classList.remove('border-red-500');
                        if (idInput.value && (idInput.value.length !== 10 || !/^\d+$/.test(idInput.value))) { idHint.style.display = 'block'; idInput.classList.add('border-red-500'); isValid = false; }
                        if (phoneInput.value && (phoneInput.value.length !== 10 || !phoneInput.value.startsWith('05'))) { phoneHint.style.display = 'block'; phoneInput.classList.add('border-red-500'); isValid = false; }
                    }
                    if (!isValid) return; 

                    const data = Object.fromEntries(new FormData(form).entries()); 
                    
                    const originalProject = state.editingId ? state.projects.find(p => p.id === state.editingId) : null;

                    if (state.editingId) { 
                        const index = state[type].findIndex(item => item.id === state.editingId); 
                        if (index !== -1) state[type][index] = { ...state[type][index], ...data }; 
                    } else { 
                        data.id = Date.now().toString() + Math.random().toString(16).slice(2); 
                        state[type].push(data); 
                    } 

                    if (type === 'projects' && data.progress == 100 && (!originalProject || originalProject.progress < 100)) {
                        triggerConfetti();
                    }

                    saveState();
                    renderAll(); 
                    closeModal(); 
                } 
            });
            
            function triggerConfetti() {
                let container = document.querySelector('.confetti-container');
                if (!container) {
                    container = document.createElement('div');
                    container.className = 'confetti-container';
                    document.body.appendChild(container);
                }
                
                const colors = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#03a9f4', '#00bcd4', '#009688', '#4caf50', '#8bc34a', '#cddc39', '#ffeb3b', '#ffc107', '#ff9800'];
                for (let i = 0; i < 100; i++) {
                    const confetti = document.createElement('div');
                    confetti.className = 'confetti';
                    confetti.style.left = `${Math.random() * 100}vw`;
                    confetti.style.animationDelay = `${Math.random() * 2}s`;
                    confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
                    container.appendChild(confetti);
                }

                setTimeout(() => {
                    if(container.parentNode) {
                        container.remove();
                    }
                }, 5000);
            }

            function updateDashboard() { document.getElementById('total-employees').textContent = state.employees.length; document.getElementById('total-equipment').textContent = state.equipment.length; document.getElementById('total-projects').textContent = state.projects.length; }
            const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];
            function updateDashboardHeader() { 
                const el = document.getElementById('greeting-message'); 
                if (!el) return; 
                const hour = new Date().getHours(); 
                let msg = (hour >= 5 && hour < 12) ? 'صباح الخير' : (hour >= 12 && hour < 18) ? 'طاب يومك' : 'مساء الخير'; 
                el.textContent = msg;

                const quotes = ["لا تنتظر الفرصة، بل اصنعها بنفسك.", "النجاح هو مجموع جهود صغيرة تتكرر يوماً بعد يوم.", "كل إنجاز عظيم كان في البداية مجرد حلم.", "ابدأ من حيث أنت، استخدم ما لديك، افعل ما تستطيع.", "الشخص الوحيد الذي يجب أن تحاول أن تكون أفضل منه، هو أنت بالأمس."];
                const quoteEl = document.getElementById('encouraging-quote');
                if (quoteEl) {
                    quoteEl.textContent = `"${randomItem(quotes)}"`;
                }
            }
            window.closeModal = closeModal;
            function getInitialData() {
                return { 
                    employees: [], 
                    equipment: [], 
                    projects: [],
                    searchTerms: { employees: '', equipment: '', projects: '' }
                };
            }

            loadState();
            renderAll();
        });
