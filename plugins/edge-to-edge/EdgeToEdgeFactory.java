package cl.aura.gradle;

import com.android.build.api.instrumentation.AsmClassVisitorFactory;
import com.android.build.api.instrumentation.ClassContext;
import com.android.build.api.instrumentation.ClassData;
import com.android.build.api.instrumentation.InstrumentationParameters;
import org.objectweb.asm.ClassVisitor;
import org.objectweb.asm.MethodVisitor;
import org.objectweb.asm.Opcodes;

/**
 * Removes the window calls Play flags for edge-to-edge. The screen still draws
 * under the system bars; these calls only painted the old bar colors.
 */
public abstract class EdgeToEdgeFactory
    implements AsmClassVisitorFactory<InstrumentationParameters.None> {

  @Override
  public ClassVisitor createClassVisitor(ClassContext classContext, ClassVisitor next) {
    return new ClassVisitor(Opcodes.ASM9, next) {
      @Override
      public MethodVisitor visitMethod(
          int access, String name, String descriptor, String signature, String[] exceptions) {
        MethodVisitor visitor = super.visitMethod(access, name, descriptor, signature, exceptions);
        if (visitor == null) {
          return null;
        }
        return new MethodVisitor(Opcodes.ASM9, visitor) {
          @Override
          public void visitMethodInsn(
              int opcode, String owner, String methodName, String methodDescriptor, boolean isInterface) {
            if (opcode == Opcodes.INVOKEVIRTUAL && "android/view/Window".equals(owner)) {
              if (isColorSetter(methodName, methodDescriptor)) {
                super.visitInsn(Opcodes.POP2);
                return;
              }
              if (isColorGetter(methodName, methodDescriptor)) {
                super.visitInsn(Opcodes.POP);
                super.visitInsn(Opcodes.ICONST_0);
                return;
              }
            }
            super.visitMethodInsn(opcode, owner, methodName, methodDescriptor, isInterface);
          }

          @Override
          public void visitFieldInsn(int opcode, String owner, String fieldName, String fieldDescriptor) {
            if (opcode == Opcodes.GETSTATIC
                && "android/view/WindowManager$LayoutParams".equals(owner)
                && "I".equals(fieldDescriptor)) {
              if ("LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES".equals(fieldName)) {
                super.visitInsn(Opcodes.ICONST_1);
                return;
              }
              if ("LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT".equals(fieldName)) {
                super.visitInsn(Opcodes.ICONST_0);
                return;
              }
            }
            super.visitFieldInsn(opcode, owner, fieldName, fieldDescriptor);
          }
        };
      }
    };
  }

  @Override
  public boolean isInstrumentable(ClassData classData) {
    return true;
  }

  private static boolean isColorSetter(String name, String descriptor) {
    return "(I)V".equals(descriptor)
        && ("setStatusBarColor".equals(name)
            || "setNavigationBarColor".equals(name)
            || "setNavigationBarDividerColor".equals(name));
  }

  private static boolean isColorGetter(String name, String descriptor) {
    return "()I".equals(descriptor)
        && ("getStatusBarColor".equals(name) || "getNavigationBarColor".equals(name));
  }
}
