/**
 * The line Inka draws round the selected block is only a line, in a colour
 * the editor picks in Preferences (Paper 1.5, "Selection line").
 *
 * Before: the selected block was washed in Inka's teal (multiplied over the
 * block), which clashed with a site's own colours, and nothing let an editor
 * change it.
 */
import { test, expect } from '../fixtures';
import { AdminUIHelper } from '../helpers/AdminUIHelper';

const PAGE = '/test-page';
const BLOCK = 'block-1-uuid';
const TEAL = 'rgb(47, 127, 115)';
const ORANGE = 'rgb(234, 88, 12)';

const outlineStyle = (page) =>
  page.locator('.volto-hydra-block-outline').first().evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      border: s.borderTopColor,
      background: s.backgroundColor,
      blend: s.mixBlendMode,
    };
  });

async function openPreferences(page) {
  await page.locator('#toolbar-personal').click();
  await page.locator('#toolbar .personal-tools li > button').first().click();
  const field = page.locator('.mineral-selection-line');
  await expect(field).toBeVisible({ timeout: 5000 });
  return field;
}

test.describe('selection line (Paper 1.5)', () => {
  test('the selected block gets a line in the accent and no fill', async ({ page }) => {
    const helper = new AdminUIHelper(page);
    await helper.login();
    await helper.navigateToEdit(PAGE);
    await helper.clickBlockInIframe(BLOCK);

    await expect(page.locator('.volto-hydra-block-outline').first()).toBeVisible();
    expect(await outlineStyle(page)).toEqual({
      border: TEAL,
      background: 'rgba(0, 0, 0, 0)',
      blend: 'normal',
    });
  });

  test('a colour chosen in Preferences draws the line, here and in the page', async ({ page }) => {
    const helper = new AdminUIHelper(page);
    await helper.login();
    await helper.navigateToView(PAGE);

    const field = await openPreferences(page);
    await expect(field.getByText('Selection line', { exact: true })).toBeVisible();
    await expect(field.getByText("The line Inka draws round the block you picked.", { exact: false })).toBeVisible();
    // Each swatch shows its colour (the rail's menus clear buttons' backgrounds).
    await expect(field.getByRole('radio', { name: 'Orange' })).toHaveCSS('background-color', ORANGE);
    await expect(field.getByRole('radio', { name: 'Teal' })).toHaveCSS('background-color', TEAL);
    await expect(field.getByRole('radio', { name: 'Teal' })).toHaveAttribute('aria-checked', 'true');

    await field.getByRole('radio', { name: 'Orange' }).click();
    await expect(field.getByRole('radio', { name: 'Orange' })).toHaveAttribute('aria-checked', 'true');
    await expect(field.getByRole('textbox', { name: 'Selection line colour' })).toHaveValue('#EA580C');
    // Applied at once, and kept by this browser.
    expect(
      await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--inka-selection').trim()),
    ).toBe('#EA580C');
    expect(await page.evaluate(() => localStorage.getItem('inka.selectionColour'))).toBe('#EA580C');
    await page.keyboard.press('Escape');

    await helper.navigateToEdit(PAGE);
    await helper.clickBlockInIframe(BLOCK);
    expect((await outlineStyle(page)).border).toBe(ORANGE);
    // The page draws its own chrome (the drop line) in it too.
    await expect
      .poll(() =>
        helper.getIframe().locator('html').evaluate((el) => el.style.getPropertyValue('--inka-selection')),
      )
      .toBe('#EA580C');
  });

  test('a typed colour applies, and one that is not a colour is refused', async ({ page }) => {
    const helper = new AdminUIHelper(page);
    await helper.login();
    await helper.navigateToView(PAGE);

    const field = await openPreferences(page);
    const hex = field.getByRole('textbox', { name: 'Selection line colour' });
    await hex.fill('#123456');
    expect(await page.evaluate(() => localStorage.getItem('inka.selectionColour'))).toBe('#123456');

    await hex.fill('#12');
    await hex.press('Enter');
    await expect(hex).toHaveAttribute('aria-invalid', 'true');
    await expect(field.getByRole('alert')).toHaveText('A colour like #2F7F73');
    expect(await page.evaluate(() => localStorage.getItem('inka.selectionColour'))).toBe('#123456');

    // Teal again is no choice at all: Inka's accent.
    await field.getByRole('radio', { name: 'Teal' }).click();
    expect(await page.evaluate(() => localStorage.getItem('inka.selectionColour'))).toBeNull();
  });
});
