import {waitForAsync, ComponentFixture, TestBed} from '@angular/core/testing';

import {Component, ViewChild, provideZoneChangeDetection} from '@angular/core';
import {By} from '@angular/platform-browser';
import {AngularMyDatePickerModule} from '../angular-mydatepicker.module';
import {AngularMyDatePickerDirective} from '../angular-mydatepicker.input';
import {IAngularMyDpOptions, IMyOptions} from '../interfaces/my-options.interface';
import {IMyViewportCorrection} from '../interfaces/my-viewport-correction.interface';

let comp: AngularMyDatePickerPositioningTestComponent;
let fixture: ComponentFixture<AngularMyDatePickerPositioningTestComponent>;
let el: HTMLElement;

// Minimal harness for the positioning specs. No `changeDetection: Eager` marker: this component
// never receives same-reference inputs refreshed from outside (the OnPush-bridge rationale for
// the lib/demo components does not apply), so it stays on the v22 default and lint-neutral.
@Component({
  standalone: false,
  template: '<input class="myDateInput" type="text" name="mydate" [options]="options" angular-mydatepicker #dp="angular-mydatepicker" />'
})
class AngularMyDatePickerPositioningTestComponent {
  @ViewChild('dp', {static: true}) vcDp: AngularMyDatePickerDirective;

  options: IAngularMyDpOptions = {};

  openCalendar(): void {
    this.vcDp.openCalendar();
  }

  closeCalendar(): void {
    this.vcDp.closeCalendar();
  }

  parseOptions(opts: IMyOptions): void {
    this.vcDp.parseOptions(opts);
  }

  computeViewportCorrection(inputRect: DOMRect, selectorRect: DOMRect, viewportWidth: number, viewportHeight: number): IMyViewportCorrection {
    return this.vcDp.computeViewportCorrection(inputRect, selectorRect, viewportWidth, viewportHeight);
  }
}

function rect(x: number, y: number, width: number, height: number): DOMRect {
  return new DOMRect(x, y, width, height);
}

function getSelector(): HTMLElement {
  return document.querySelector('.myDpSelector');
}

describe('AngularMyDatePickerDirective - viewport-aware positioning', () => {
  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [AngularMyDatePickerPositioningTestComponent],
      imports: [AngularMyDatePickerModule],
      providers: [provideZoneChangeDetection()]
    });
    fixture = TestBed.createComponent(AngularMyDatePickerPositioningTestComponent);
    comp = fixture.componentInstance;
    el = fixture.debugElement.query(By.css('.myDateInput')).nativeElement;
  }));

  describe('correction computation', () => {
    // Synthetic geometry; default options (showSelectorArrow: true -> gap 12, margin 8).

    it('leaves a selector that fits below the input untouched', () => {
      comp.parseOptions({});
      const correction: IMyViewportCorrection = comp.computeViewportCorrection(rect(0, 8, 400, 30), rect(0, 50, 266, 266), 1024, 768);
      expect(correction).toEqual({topDelta: 0, leftDelta: 0, flipped: false});
    });

    it('flips the selector above the input when it overflows the bottom and there is more room above', () => {
      comp.parseOptions({});
      // input 700..730, selector 742..1008 (overflows 768); spaceAbove 688 > spaceBelow 26
      const correction: IMyViewportCorrection = comp.computeViewportCorrection(rect(0, 700, 400, 30), rect(0, 742, 266, 266), 1024, 768);
      expect(correction.flipped).toBe(true);
      expect(correction.topDelta).toBe(422 - 742); // desired top = 700 - 12 - 266 = 422
    });

    it('clamps to the bottom edge when it overflows but there is more room below', () => {
      comp.parseOptions({});
      // viewport 300 tall: selector 50..316 overflows; spaceBelow 250 > spaceAbove -4
      const correction: IMyViewportCorrection = comp.computeViewportCorrection(rect(0, 8, 400, 30), rect(0, 50, 266, 266), 1024, 300);
      expect(correction.flipped).toBe(false);
      expect(correction.topDelta).toBe(26 - 50); // clamped to 300 - 266 - 8 = 26
    });

    it('pins to the top margin when the viewport is shorter than the selector', () => {
      comp.parseOptions({});
      // viewport 200 tall, selector 266 tall: neither side fits
      const correction: IMyViewportCorrection = comp.computeViewportCorrection(rect(0, 8, 400, 30), rect(0, 50, 266, 266), 1024, 200);
      expect(correction.flipped).toBe(false);
      expect(correction.topDelta).toBe(8 - 50); // pinned to the 8px margin
    });

    it('honors openSelectorTopOfInput: clamps above instead of flipping down', () => {
      comp.parseOptions({openSelectorTopOfInput: true});
      // selector above the input (bottom 246 <= input top 300) but overflowing the top
      const correction: IMyViewportCorrection = comp.computeViewportCorrection(rect(0, 300, 400, 30), rect(0, -20, 266, 266), 1024, 768);
      expect(correction.flipped).toBe(true); // stays above - the explicit option wins
      expect(correction.topDelta).toBe(8 - (-20)); // clamped to the top margin
    });

    it('clamps horizontally when the selector overflows the right edge', () => {
      comp.parseOptions({});
      const correction: IMyViewportCorrection = comp.computeViewportCorrection(rect(0, 8, 400, 30), rect(900, 50, 266, 266), 1024, 768);
      expect(correction.leftDelta).toBe(750 - 900); // clamped to 1024 - 266 - 8 = 750
      expect(correction.topDelta).toBe(0);
    });

    it('clamps horizontally when the selector overflows the left edge', () => {
      comp.parseOptions({});
      const correction: IMyViewportCorrection = comp.computeViewportCorrection(rect(0, 8, 400, 30), rect(-20, 50, 266, 266), 1024, 768);
      expect(correction.leftDelta).toBe(8 - (-20)); // clamped to the 8px margin
    });

    it('never nudges a selector that is inside the viewport horizontally', () => {
      comp.parseOptions({});
      // left edge at 2px: inside the viewport -> no margin nudge (correction is overflow-triggered)
      const correction: IMyViewportCorrection = comp.computeViewportCorrection(rect(0, 8, 400, 30), rect(2, 50, 266, 266), 1024, 768);
      expect(correction).toEqual({topDelta: 0, leftDelta: 0, flipped: false});
    });

    it('reports the flipped state for a selector that is above the input', () => {
      comp.parseOptions({});
      const correction: IMyViewportCorrection = comp.computeViewportCorrection(rect(0, 300, 400, 30), rect(0, 22, 266, 266), 1024, 768);
      expect(correction).toEqual({topDelta: 0, leftDelta: 0, flipped: true});
    });
  });

  describe('integration', () => {
    it('flips the selector above the input near the viewport bottom', () => {
      comp.parseOptions({appendSelectorToBody: true});
      el.style.position = 'absolute';
      el.style.top = (window.innerHeight - 100) + 'px';
      el.style.left = '100px';

      comp.openCalendar();
      fixture.detectChanges();

      const selector: HTMLElement = getSelector();
      expect(selector).not.toBeNull();
      const inputRect: DOMRect = el.getBoundingClientRect();
      const selectorRect: DOMRect = selector.getBoundingClientRect();
      expect(selectorRect.bottom).toBeLessThanOrEqual(inputRect.top);
      expect(selector.classList.contains('myDpSelectorFlipped')).toBe(true);

      comp.closeCalendar();
    });

    it('clamps the selector into the viewport near the right edge', () => {
      comp.parseOptions({appendSelectorToBody: true, alignSelectorRight: true});
      el.style.position = 'absolute';
      el.style.top = '100px';
      el.style.left = (window.innerWidth - 150) + 'px';

      comp.openCalendar();
      fixture.detectChanges();

      const selector: HTMLElement = getSelector();
      expect(selector).not.toBeNull();
      expect(selector.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth);

      comp.closeCalendar();
    });

    it('repositions (flip state) when the input moves while open', waitForAsync(async () => {
      comp.parseOptions({appendSelectorToBody: true});
      el.style.position = 'absolute';
      el.style.top = '100px';
      el.style.left = '100px';

      comp.openCalendar();
      fixture.detectChanges();
      const selector: HTMLElement = getSelector();
      // The base placement sits below the input and fits the viewport: not flipped.

      // Move the input fully below the selector's span, then trigger a reposition
      el.style.top = (window.innerHeight - 30) + 'px';
      window.dispatchEvent(new Event('resize'));
      await new Promise<void>(resolve => setTimeout(resolve, 50)); // rAF-throttled handler
      expect(selector.classList.contains('myDpSelectorFlipped')).toBe(true);

      // Move the input back above the selector, then trigger again
      el.style.top = '100px';
      window.dispatchEvent(new Event('resize'));
      await new Promise<void>(resolve => setTimeout(resolve, 50));
      expect(selector.classList.contains('myDpSelectorFlipped')).toBe(false);

      comp.closeCalendar();
    }));

    it('registers and removes the reposition listeners around open/close', () => {
      const addSpy = spyOn(window, 'addEventListener').and.callThrough();
      const removeSpy = spyOn(window, 'removeEventListener').and.callThrough();

      comp.parseOptions({appendSelectorToBody: true});
      el.style.position = 'absolute';
      el.style.top = '100px';
      el.style.left = '100px';

      comp.openCalendar();
      fixture.detectChanges();
      comp.closeCalendar();

      const addedTypes: Array<string> = addSpy.calls.allArgs().map(args => args[0]);
      const removedTypes: Array<string> = removeSpy.calls.allArgs().map(args => args[0]);
      expect(addedTypes).toContain('scroll');
      expect(addedTypes).toContain('resize');
      expect(removedTypes).toContain('scroll');
      expect(removedTypes).toContain('resize');
    });

    it('leaves inline mode untouched (no correction, no reposition listeners)', () => {
      const addSpy = spyOn(window, 'addEventListener').and.callThrough();

      comp.parseOptions({inline: true});
      fixture.detectChanges();

      const addedTypes: Array<string> = addSpy.calls.allArgs().map(args => args[0]);
      expect(addedTypes).not.toContain('scroll');
      expect(addedTypes).not.toContain('resize');
      expect(addedTypes).not.toContain('click');

      const selector: HTMLElement = getSelector();
      expect(selector.classList.contains('myDpSelectorPosInitial')).toBe(true);
    });
  });
});
