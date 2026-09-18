<script setup lang="ts">
import Bento from './bento.vue'
</script>

<template>
  <div class="home-page">
    <section class="home-intro" aria-labelledby="home-name">
      <div class="home-intro-copy">
        <p class="home-intro-label">
          HELLO, I AM
        </p>
        <h1 id="home-name">
          Ji Liu
        </h1>
        <p class="home-intro-description">
          欢迎来到我的个人网站。
        </p>
      </div>
      <div class="home-contact" aria-label="联系邮箱">
        <span class="home-contact-label">CONTACT / EMAIL</span>
        <a href="mailto:godlj0921@gmail.com">godlj0921@gmail.com</a>
        <a href="mailto:1026040820@njupt.edu.cn">1026040820@njupt.edu.cn</a>
      </div>
    </section>
    <Suspense>
      <Bento />
    </Suspense>
  </div>
</template>

<style scoped>
.home-intro {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 28px;
  width: min(100%, 970px);
  margin: 0 auto 30px;
  padding: 28px 32px;
  border: 1px solid var(--card-border);
  border-radius: 18px;
  background: var(--card--bg);
  box-shadow: var(--ui-main-box-shadow);
}

.home-intro-label,
.home-contact-label {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  opacity: 0.6;
}

.home-intro h1 {
  margin: 8px 0 4px;
  font-size: clamp(42px, 6vw, 72px);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.06em;
}

.home-intro-description {
  margin: 0;
  font-size: 14px;
  opacity: 0.7;
}

.home-contact {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.home-contact a {
  color: var(--text-color);
  font-size: 14px;
  font-weight: 600;
  overflow-wrap: anywhere;
  text-decoration: underline;
  text-decoration-color: currentColor;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
}

.home-contact a:hover,
.home-contact a:focus-visible {
  text-decoration-thickness: 2px;
}

@media (max-width: 640px) {
  .home-intro {
    flex-direction: column;
    align-items: flex-start;
    gap: 24px;
    padding: 24px;
  }
}
</style>
