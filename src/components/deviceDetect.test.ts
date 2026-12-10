import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyViewport, detectIsTouchDevice } from './deviceDetect';

test('detectIsTouchDevice hides mobile controls on desktop and laptop computers', () => {
  // Standard desktop mouse + hover PC (even if window is narrow)
  assert.equal(
    detectIsTouchDevice({
      coarsePointer: false,
      finePointer: true,
      hoverCapable: true,
      maxTouchPoints: 0,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
    }),
    false,
  );

  // Touchscreen Windows laptop using trackpad/mouse
  assert.equal(
    detectIsTouchDevice({
      coarsePointer: false,
      finePointer: true,
      hoverCapable: true,
      maxTouchPoints: 10,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
    }),
    false,
  );

  // macOS desktop Safari / Chrome
  assert.equal(
    detectIsTouchDevice({
      coarsePointer: false,
      finePointer: true,
      hoverCapable: true,
      maxTouchPoints: 0,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15',
    }),
    false,
  );
});

test('detectIsTouchDevice enables mobile controls on mobile phones and tablets', () => {
  // iPhone
  assert.equal(
    detectIsTouchDevice({
      coarsePointer: true,
      finePointer: false,
      hoverCapable: false,
      maxTouchPoints: 5,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
    }),
    true,
  );

  // Android phone
  assert.equal(
    detectIsTouchDevice({
      coarsePointer: true,
      finePointer: false,
      hoverCapable: false,
      maxTouchPoints: 5,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36',
    }),
    true,
  );

  // Android tablet (without "Mobile" token, with "Tablet" or coarse pointer)
  assert.equal(
    detectIsTouchDevice({
      coarsePointer: true,
      finePointer: false,
      hoverCapable: false,
      maxTouchPoints: 10,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-X910) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
    }),
    true,
  );

  // iPadOS 17 Safari in desktop-site mode (reports Macintosh UA, maxTouchPoints=5, coarse primary pointer)
  assert.equal(
    detectIsTouchDevice({
      coarsePointer: true,
      finePointer: false,
      hoverCapable: false,
      maxTouchPoints: 5,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15',
    }),
    true,
  );
});

test('classifyViewport distinguishes phone portrait/landscape, tablet, laptop, and high-DPI desktop', () => {
  const phonePortrait = classifyViewport(390, 844, true, 3);
  assert.equal(phonePortrait.orientation, 'portrait');
  assert.equal(phonePortrait.deviceCategory, 'phone');
  assert.equal(phonePortrait.isCompactPhone, true);
  assert.equal(phonePortrait.isShortLandscape, false);
  assert.equal(phonePortrait.isPhoneLayout, true);
  assert.equal(phonePortrait.isTablet, false);
  assert.equal(phonePortrait.dpr, 3);

  const phoneLandscape = classifyViewport(844, 390, true, 3);
  assert.equal(phoneLandscape.orientation, 'landscape');
  assert.equal(phoneLandscape.deviceCategory, 'phone');
  assert.equal(phoneLandscape.isCompactPhone, false);
  assert.equal(phoneLandscape.isShortLandscape, true);
  assert.equal(phoneLandscape.isPhoneLayout, true);

  const tabletLandscape = classifyViewport(1024, 768, true, 2);
  assert.equal(tabletLandscape.orientation, 'landscape');
  assert.equal(tabletLandscape.deviceCategory, 'tablet');
  assert.equal(tabletLandscape.isTablet, true);
  assert.equal(tabletLandscape.isPhoneLayout, false);
  assert.equal(tabletLandscape.isShortLandscape, false);

  const laptop = classifyViewport(1280, 720, false, 1.5);
  assert.equal(laptop.deviceCategory, 'laptop');
  assert.equal(laptop.isTouchDevice, false);
  assert.equal(laptop.isShortLandscape, false);

  const desktopUltrawide = classifyViewport(2560, 1080, false, 2);
  assert.equal(desktopUltrawide.deviceCategory, 'desktop');
  assert.equal(desktopUltrawide.orientation, 'landscape');
  assert.equal(desktopUltrawide.dpr, 2);
});
