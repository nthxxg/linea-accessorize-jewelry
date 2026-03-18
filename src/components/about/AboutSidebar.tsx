import { NavLink } from 'react-router-dom';

const aboutPages = [
  { name: 'Câu chuyện của chúng tôi', path: '/about/our-story' },
  { name: 'Phát triển bền vững', path: '/about/sustainability' },
  { name: 'Hướng dẫn chọn size', path: '/about/size-guide' },
  { name: 'Chăm sóc khách hàng', path: '/about/customer-care' },
  { name: 'Câu hỏi thường gặp', path: '/about/faq' },
  { name: 'Hướng dẫn mua sắm', path: '/about/shopping-guide' },
  { name: 'Tìm cửa hàng', path: '/about/store-locator' },
];

const AboutSidebar = () => {
  return (
    <aside className="hidden md:block w-64 sticky top-32 h-fit px-6">
      <nav className="space-y-1">
        <h3 className="text-lg font-light text-foreground mb-6">Giới thiệu</h3>
        {aboutPages.map((page) => (
          <NavLink
            key={page.path}
            to={page.path}
            className={({ isActive }) =>
              `block py-2 text-sm font-light transition-all ${
                isActive
                  ? 'text-[hsl(var(--brand))] underline decoration-2 underline-offset-4'
                  : 'text-muted-foreground hover:text-foreground hover:underline hover:decoration-1 hover:underline-offset-4'
              }`
            }
          >
            {page.name}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default AboutSidebar;
