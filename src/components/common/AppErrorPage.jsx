import React from 'react';
import './AppErrorBoundary.css';

export default function AppErrorPage() {
    return (
      <main className="app-error-page">
        <section className="app-error-card" role="alert" aria-labelledby="app-error-title">
          <a className="app-error-brand" href="/" aria-label="V-Eval — Trang chủ">V-Eval<span aria-hidden="true">.</span></a>
          <div className="app-error-symbol" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 8v5m0 3h.01" />
              <circle cx="12" cy="12" r="9" />
            </svg>
          </div>
          <h1 id="app-error-title">Có chút trục trặc khi tải trang</h1>
          <p>Vui lòng tải lại để tiếp tục ở màn hình bạn đang dùng.</p>
          <button className="app-error-reload" type="button" onClick={() => window.location.reload()}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 7v5h-5M4 17v-5h5" /><path d="M6.1 7a7 7 0 0 1 11.5-1L20 9M4 15l2.4 3A7 7 0 0 0 17.9 17" />
            </svg>
            Tải lại trang
          </button>
          <p className="app-error-note">Nếu lỗi vẫn tiếp diễn, bạn hãy thử lại sau ít phút.<br />Nội dung đang nhập chưa lưu có thể cần nhập lại.</p>
        </section>
      </main>
    );
}
