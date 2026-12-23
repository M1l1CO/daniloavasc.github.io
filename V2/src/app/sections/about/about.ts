import {
  afterNextRender,
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { LanguageService } from '../../shared/i18n/language.service';
import { TranslatePipe } from '../../shared/i18n/translate.pipe';

@Component({
  imports: [TranslatePipe],
  selector: 'app-about',
  styleUrl: './about.css',
  templateUrl: './about.html',
})
export class About implements OnDestroy {
  private readonly i18n = inject(LanguageService);
  @ViewChild('profileAvatar') private profileAvatar?: ElementRef<HTMLImageElement>;
  @ViewChild('profileCopy') private profileCopy?: ElementRef<HTMLElement>;

  readonly coverSlides = [
    {
      before: 'ENGENHARIA QUE ',
      highlight: 'MOVE',
      after: ' SISTEMAS CRÍTICOS.',
      description: 'Engenharia de software para plataformas financeiras e operações críticas.',
    },
    {
      before: 'TECNOLOGIA FINANCEIRA. FEITA PARA ',
      highlight: 'CONFIAR',
      after: '.',
      description: 'C#/.NET, Angular e microsserviços com foco em qualidade e segurança.',
    },
    {
      before: 'SOFTWARE QUE ',
      highlight: 'PROTEGE',
      after: ' E ESCALA.',
      description: 'Prevenção a fraudes, sistemas distribuídos e entrega contínua.',
    },
  ];

  minProfilePosition = 0;
  maxProfilePosition = 100;
  profilePosition = 0;
  profileCopyOffset = 0;
  isDragging = false;
  activeCoverSlide = 0;
  showCoverCarousel = true;
  coverRotationEnabled = true;
  coverRotationScheduled = false;
  prefersReducedMotion = true;
  coverPointerX = 50;
  coverPointerY = 50;

  private activePointerId: number | null = null;
  private dragStartX = 0;
  private dragStartPosition = 50;
  private dragPanelWidth = 0;
  private profilePanelWidth = 0;
  private initialProfilePosition = 0;
  private initialProfileCopyOffset = 0;
  private coverRotationTimer: number | null = null;
  private coverPointerInside = false;
  private coverHasFocus = false;

  constructor(private readonly changeDetectorRef: ChangeDetectorRef) {
    afterNextRender(() => {
      this.prefersReducedMotion =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      this.scheduleCoverRotation();

      const avatar = this.profileAvatar?.nativeElement;
      const copy = this.profileCopy?.nativeElement;
      if (!avatar || !copy || !this.updatePositionBounds(avatar)) {
        return;
      }

      const panel = avatar.closest('.profile-panel');
      if (!(panel instanceof HTMLElement)) {
        return;
      }

      const copyInset = Number.parseFloat(getComputedStyle(copy).paddingLeft);
      const copyContentLeft =
        copy.getBoundingClientRect().left - panel.getBoundingClientRect().left + copyInset;
      this.initialProfileCopyOffset = Math.min(
        40,
        Math.max(12, this.profilePanelWidth * 0.03),
      );
      const avatarCenter =
        copyContentLeft +
        this.initialProfileCopyOffset +
        avatar.getBoundingClientRect().width / 2;
      this.initialProfilePosition = Math.min(
        this.maxProfilePosition,
        Math.max(this.minProfilePosition, (avatarCenter / this.profilePanelWidth) * 100),
      );
      this.setProfilePosition(this.initialProfilePosition);
      this.changeDetectorRef.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.clearCoverRotationTimer();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }

  get profilePositionText(): string {
    if (Math.abs(this.profilePosition - this.initialProfilePosition) < 0.1) {
      return this.i18n.translate('Alinhado com o início do texto');
    }

    return this.i18n.translate('Foto a {percent}% da esquerda').replace('{percent}', String(Math.round(this.profilePosition)));
  }

  coverSlideLabel(index: number): string {
    return `${this.i18n.translate('Destaque')} ${index + 1} ${this.i18n.translate('de')} ${this.coverSlides.length}`;
  }

  trackCoverPointer(event: PointerEvent): void {
    if (event.pointerType === 'touch' || !(event.currentTarget instanceof HTMLElement)) {
      return;
    }

    const coverBounds = event.currentTarget.getBoundingClientRect();
    if (coverBounds.width === 0 || coverBounds.height === 0) {
      return;
    }

    this.coverPointerX = Math.min(
      100,
      Math.max(0, ((event.clientX - coverBounds.left) / coverBounds.width) * 100),
    );
    this.coverPointerY = Math.min(
      100,
      Math.max(0, ((event.clientY - coverBounds.top) / coverBounds.height) * 100),
    );
  }

  resetCoverPointer(): void {
    this.coverPointerX = 50;
    this.coverPointerY = 50;
  }

  pauseCoverRotation(event: PointerEvent): void {
    if (event.pointerType === 'touch') {
      return;
    }

    this.coverPointerInside = true;
    this.clearCoverRotationTimer();
  }

  resumeCoverRotation(): void {
    this.coverPointerInside = false;
    this.scheduleCoverRotation();
  }

  pauseCoverRotationForFocus(): void {
    this.coverHasFocus = true;
    this.clearCoverRotationTimer();
  }

  resumeCoverRotationAfterFocus(event: FocusEvent): void {
    const cover = event.currentTarget;
    if (cover instanceof HTMLElement && event.relatedTarget instanceof Node && cover.contains(event.relatedTarget)) {
      return;
    }

    this.coverHasFocus = false;
    this.scheduleCoverRotation();
  }

  toggleCoverRotation(): void {
    this.coverRotationEnabled = !this.coverRotationEnabled;
    this.clearCoverRotationTimer();
    this.scheduleCoverRotation();
  }

  selectCoverSlide(index: number): void {
    if (index < 0 || index >= this.coverSlides.length) {
      return;
    }

    this.activeCoverSlide = index;
    this.clearCoverRotationTimer();
    this.scheduleCoverRotation();
  }

  previousCoverSlide(): void {
    this.selectCoverSlide(
      (this.activeCoverSlide + this.coverSlides.length - 1) % this.coverSlides.length,
    );
  }

  nextCoverSlide(): void {
    this.selectCoverSlide((this.activeCoverSlide + 1) % this.coverSlides.length);
  }

  private scheduleCoverRotation(): void {
    if (
      this.coverRotationTimer !== null ||
      !this.showCoverCarousel ||
      this.prefersReducedMotion ||
      !this.coverRotationEnabled ||
      this.coverPointerInside ||
      this.coverHasFocus ||
      document.hidden
    ) {
      return;
    }

    this.coverRotationTimer = window.setTimeout(() => {
      this.coverRotationTimer = null;
      this.coverRotationScheduled = false;
      this.activeCoverSlide = (this.activeCoverSlide + 1) % this.coverSlides.length;
      this.scheduleCoverRotation();
      this.changeDetectorRef.markForCheck();
    }, 8000);
    this.coverRotationScheduled = true;
  }

  private clearCoverRotationTimer(): void {
    if (this.coverRotationTimer !== null) {
      window.clearTimeout(this.coverRotationTimer);
      this.coverRotationTimer = null;
    }

    this.coverRotationScheduled = false;
  }

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearCoverRotationTimer();
      return;
    }

    this.scheduleCoverRotation();
  };

  startDrag(event: PointerEvent): void {
    if (
      event.button !== 0 ||
      !(event.currentTarget instanceof HTMLElement) ||
      !this.updatePositionBounds(event.currentTarget)
    ) {
      return;
    }

    event.preventDefault();
    this.activePointerId = event.pointerId;
    this.dragStartX = event.clientX;
    this.dragStartPosition = this.profilePosition;
    const panel = event.currentTarget.closest('.profile-panel');
    this.dragPanelWidth = panel instanceof HTMLElement ? panel.clientWidth : 0;
    this.isDragging = true;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  moveDrag(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }

    if (this.dragPanelWidth > 0) {
      const positionDelta = ((event.clientX - this.dragStartX) / this.dragPanelWidth) * 100;
      this.setProfilePosition(this.dragStartPosition + positionDelta);
    }
  }

  endDrag(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }

    this.activePointerId = null;
    this.isDragging = false;

    if (
      event.currentTarget instanceof HTMLElement &&
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  adjustPosition(event: KeyboardEvent): void {
    if (
      !(event.currentTarget instanceof HTMLElement) ||
      !this.updatePositionBounds(event.currentTarget)
    ) {
      return;
    }

    let position = this.profilePosition;

    switch (event.key) {
      case 'ArrowLeft':
        position -= 4;
        break;
      case 'ArrowRight':
        position += 4;
        break;
      case 'Home':
        position = this.minProfilePosition;
        break;
      case 'End':
        position = this.maxProfilePosition;
        break;
      case 'Escape':
        position = this.initialProfilePosition;
        break;
      default:
        return;
    }

    event.preventDefault();
    this.setProfilePosition(position);
  }

  resetProfilePosition(): void {
    this.setProfilePosition(this.initialProfilePosition);
  }

  private updatePositionBounds(avatar: HTMLElement): boolean {
    const panel = avatar.closest('.profile-panel');
    if (!(panel instanceof HTMLElement) || panel.clientWidth === 0) {
      return false;
    }

    const halfAvatarPercent = (avatar.getBoundingClientRect().width / 2 / panel.clientWidth) * 100;
    this.profilePanelWidth = panel.clientWidth;
    this.minProfilePosition = halfAvatarPercent;
    this.maxProfilePosition = 100 - halfAvatarPercent;
    this.setProfilePosition(this.profilePosition);
    return true;
  }

  private setProfilePosition(position: number): void {
    this.profilePosition = Math.min(
      this.maxProfilePosition,
      Math.max(this.minProfilePosition, position),
    );

    const maxCopyOffset = Math.min(96, Math.max(12, (this.profilePanelWidth - 320) * 0.1));
    const positionRange = this.maxProfilePosition - this.minProfilePosition;
    this.profileCopyOffset =
      this.initialProfileCopyOffset +
      (positionRange > 0
        ? ((this.profilePosition - this.initialProfilePosition) / positionRange) * maxCopyOffset
        : 0);
  }
}
