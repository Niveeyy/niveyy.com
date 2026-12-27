// Runs before the page appears: phones and tablets get other buttons, because the apps are for computers
if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)) document.documentElement.classList.add("handheld");
