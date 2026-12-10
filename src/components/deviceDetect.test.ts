import assert from 'node:assert/strict';
import test from 'node:test';
import { detectIsTouchDevice } from './deviceDetect';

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
