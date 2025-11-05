package com.example.campusconnect12;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.view.View;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.RecyclerView;

public class RecyclerViewItemDecoration extends RecyclerView.ItemDecoration {

    private Drawable mDivider;

    public RecyclerViewItemDecoration(Context context, int resId) {
        mDivider = ContextCompat.getDrawable(context, resId);
    }

    @Override
    public void onDraw(Canvas c, RecyclerView parent, RecyclerView.State state) {
        super.onDraw(c, parent, state);

        // left margin for the divider
        int dividerLeft = 32;

        // right margin for the divider with reference to the parent width
        int dividerRight = parent.getWidth() - 32;

        // this loop creates the top and bottom divider for each items in the RV
        // as each items are different
        for (int i = 0; i < parent.getChildCount(); i++) {

            // this condition is because the last and the first items in the RV have
            // no dividers in the list
            if (i != parent.getChildCount() - 1) {
                View child = parent.getChildAt(i);

                RecyclerView.LayoutParams params = (RecyclerView.LayoutParams) child.getLayoutParams();

                // calculating the distance of the divider to be drawn from the top
                int dividerTop = child.getBottom() + params.bottomMargin;
                int dividerBottom = dividerTop + mDivider.getIntrinsicHeight();

                mDivider.setBounds(dividerLeft, dividerTop, dividerRight, dividerBottom);
                mDivider.draw(c);
            }
        }
    }
}