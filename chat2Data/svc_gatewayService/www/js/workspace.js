// 工作台的导航、快捷提问与移动端布局。会话、上传及流式回答仍由各业务模块处理。
(() => {
    const sidebar = document.getElementById('sidebar');
    const toggle = document.getElementById('toggle-nav');
    const narrow = matchMedia('(max-width: 1040px)');
    const panel = document.querySelector('.content-area');
    const guide = document.getElementById('guide');
    const question = document.getElementById('message-input');

    function setNavigation(open) {
        sidebar.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        panel.inert = narrow.matches && open;
        if (panel.inert) sidebar.querySelector('.active')?.focus();
        else if (!open && sidebar.contains(document.activeElement)) toggle.focus();
        // 侧边栏改变了图表的可用宽度。
        window.dispatchEvent(new Event('resize'));
    }
    setNavigation(!narrow.matches);
    narrow.addEventListener('change', () => setNavigation(!narrow.matches));
    toggle.onclick = () => setNavigation(sidebar.hidden);
    document.querySelector('.scrim').onclick = () => setNavigation(false);
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && narrow.matches && !guide.open) setNavigation(false);
    });
    document.getElementById('help').onclick = () => {
        if (narrow.matches) setNavigation(false);
        guide.showModal();
    };
    document.addEventListener('pageChanged', ({ detail }) => {
        const item = sidebar.querySelector('[data-page="' + detail.page + '"]');
        if (!item) return;
        document.getElementById('workspace-name').textContent =
            detail.page === 'profile' ? '个人中心' : item.textContent.trim();
        if (narrow.matches) setNavigation(false);
    });

    document.querySelectorAll('.suggestions button').forEach(button => {
        button.onclick = () => {
            question.value = button.querySelector('span').textContent;
            question.focus();
        };
    });
})();
